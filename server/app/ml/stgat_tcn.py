from __future__ import annotations

import torch
import torch.nn as nn
import torch.nn.functional as F
from torch_geometric.nn import GATv2Conv


def make_edge_index_batched(edge_index, num_nodes, batch_size, edge_attr=None, device=None):
    device = device or edge_index.device
    edge_index = edge_index.to(device)
    edge_count = edge_index.size(1)
    offsets = torch.arange(batch_size, device=device).repeat_interleave(edge_count) * num_nodes
    edge_index_batch = edge_index.repeat(1, batch_size) + offsets.unsqueeze(0)

    if edge_attr is not None:
        edge_attr_batch = edge_attr.to(device).repeat(batch_size, 1)
        return edge_index_batch, edge_attr_batch

    return edge_index_batch


class Chomp1d(nn.Module):
    def __init__(self, chomp_size: int):
        super().__init__()
        self.chomp_size = int(chomp_size)

    def forward(self, x):
        if self.chomp_size == 0:
            return x
        if self.chomp_size >= x.size(-1):
            raise ValueError(f"chomp_size={self.chomp_size} >= T={x.size(-1)}")
        return x[:, :, : -self.chomp_size].contiguous()


class ImprovedTCNBlock(nn.Module):
    def __init__(self, in_channels, out_channels, kernel_size=5, dilation=1, dropout=0.15):
        super().__init__()
        padding = (kernel_size - 1) * dilation
        self.conv_filter = nn.Conv1d(in_channels, out_channels, kernel_size, padding=padding, dilation=dilation)
        self.conv_gate = nn.Conv1d(in_channels, out_channels, kernel_size, padding=padding, dilation=dilation)
        self.chomp = Chomp1d(padding)
        self.norm = nn.LayerNorm(out_channels)
        self.dropout = nn.Dropout(dropout)
        self.layer_scale = nn.Parameter(torch.ones(out_channels) * 1e-2)
        self.downsample = nn.Conv1d(in_channels, out_channels, 1) if in_channels != out_channels else nn.Identity()

    def forward(self, x):
        residual = self.downsample(x)
        out = torch.tanh(self.conv_filter(x)) * torch.sigmoid(self.conv_gate(x))
        out = self.chomp(out)
        if out.size(-1) != residual.size(-1):
            min_t = min(out.size(-1), residual.size(-1))
            out = out[..., :min_t]
            residual = residual[..., :min_t]
        out = self.norm(out.transpose(1, 2)).transpose(1, 2)
        out = self.dropout(out)
        out = out * self.layer_scale.view(1, -1, 1)
        return F.gelu(out + residual)


class STGAT_TCN(nn.Module):
    def __init__(
        self,
        n_feat,
        n_classes=4,
        gat_hidden=64,
        gat_heads=2,
        gat_dropout=0.30,
        tcn_hidden=64,
        tcn_kernel=5,
        dropout=0.30,
        use_edge_attr=True,
    ):
        super().__init__()
        self.use_edge_attr = use_edge_attr
        edge_dim = 1 if use_edge_attr else None

        self.gat1 = GATv2Conv(
            in_channels=n_feat,
            out_channels=gat_hidden,
            heads=gat_heads,
            concat=True,
            dropout=gat_dropout,
            add_self_loops=True,
            edge_dim=edge_dim,
        )
        self.gat2 = GATv2Conv(
            in_channels=gat_hidden * gat_heads,
            out_channels=gat_hidden,
            heads=1,
            concat=False,
            dropout=gat_dropout,
            add_self_loops=True,
            edge_dim=edge_dim,
        )
        self.res_proj = nn.Linear(n_feat, gat_hidden) if n_feat != gat_hidden else nn.Identity()
        self.temporal_attn = nn.MultiheadAttention(gat_hidden, num_heads=8, dropout=dropout, batch_first=True)
        self.tcn1 = ImprovedTCNBlock(gat_hidden, tcn_hidden, kernel_size=tcn_kernel, dilation=1, dropout=dropout)
        self.tcn2 = ImprovedTCNBlock(tcn_hidden, tcn_hidden, kernel_size=tcn_kernel, dilation=2, dropout=dropout)
        self.tcn3 = ImprovedTCNBlock(tcn_hidden, tcn_hidden, kernel_size=tcn_kernel, dilation=4, dropout=dropout)
        self.cls = nn.Linear(tcn_hidden, n_classes)
        self.dropout = nn.Dropout(dropout)

    def forward(self, x, edge_index, num_nodes, edge_attr=None):
        batch_size, seq_len, n_nodes, n_feat = x.shape
        device = x.device
        graph_batch_size = batch_size * seq_len

        if self.use_edge_attr and edge_attr is not None:
            edge_index_b, edge_attr_b = make_edge_index_batched(
                edge_index, num_nodes=n_nodes, batch_size=graph_batch_size, edge_attr=edge_attr, device=device
            )
        else:
            edge_index_b = make_edge_index_batched(edge_index, num_nodes=n_nodes, batch_size=graph_batch_size, device=device)
            edge_attr_b = None

        x_graph = x.reshape(batch_size * seq_len * n_nodes, n_feat)
        residual = self.res_proj(x_graph)
        h = self.gat1(x_graph, edge_index_b, edge_attr=edge_attr_b if self.use_edge_attr else None)
        h = F.elu(h)
        h = self.dropout(h)
        h = self.gat2(h, edge_index_b, edge_attr=edge_attr_b if self.use_edge_attr else None)
        h = F.elu(h + residual)
        h = h.reshape(batch_size, seq_len, n_nodes, -1).permute(0, 2, 1, 3)

        h = h.reshape(batch_size * n_nodes, seq_len, -1)
        attn_out, _ = self.temporal_attn(h, h, h, need_weights=False)
        h = h + attn_out
        h = h.transpose(1, 2)
        h = self.tcn1(h)
        h = self.tcn2(h)
        h = self.tcn3(h)
        h = h[:, :, -1]
        logits = self.cls(h)
        return logits.reshape(batch_size, n_nodes, -1)


class FocalLoss(nn.Module):
    def __init__(self, gamma=1.5, weight=None):
        super().__init__()
        self.gamma = gamma
        self.weight = weight

    def forward(self, logits, targets):
        ce = F.cross_entropy(logits, targets, weight=self.weight, reduction="none")
        pt = torch.exp(-ce)
        return ((1 - pt) ** self.gamma * ce).mean()
