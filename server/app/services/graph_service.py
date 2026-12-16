from __future__ import annotations

from math import atan2, cos, radians, sin, sqrt

import numpy as np


STATION_COORDS = {
    "A": (42.827583, 74.583361),
    "B": (42.8117197, 74.6409131),
    "C": (42.8412637, 74.5950722),
    "D": (42.876283, 74.571118),
    "F": (42.853156, 74.592345),
    "G": (42.8735395, 74.5425914),
    "U": (42.827407, 74.581561),
}


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius_km = 6371.0
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    return radius_km * c


def build_weighted_graph(sensors: list[str], distance_threshold_km: float = 50) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    missing = [sensor for sensor in sensors if sensor not in STATION_COORDS]
    if missing:
        raise ValueError(f"Missing coordinates for sensors: {missing}")

    n_nodes = len(sensors)
    dist_mat = np.zeros((n_nodes, n_nodes), dtype=np.float32)

    for i, source in enumerate(sensors):
        for j, target in enumerate(sensors):
            if i == j:
                continue
            lat1, lon1 = STATION_COORDS[source]
            lat2, lon2 = STATION_COORDS[target]
            dist_mat[i, j] = haversine(lat1, lon1, lat2, lon2)

    nonzero = dist_mat[dist_mat > 0]
    sigma = float(np.median(nonzero)) if nonzero.size else 1.0

    edges: list[list[int]] = []
    weights: list[list[float]] = []

    if n_nodes == 1:
        edges.append([0, 0])
        weights.append([1.0])
    else:
        for i in range(n_nodes):
            for j in range(n_nodes):
                if i == j:
                    continue
                distance = float(dist_mat[i, j])
                if distance < distance_threshold_km:
                    edges.append([i, j])
                    weights.append([float(np.exp(-distance / sigma))])

    if not edges:
        raise ValueError("Graph is empty. Increase distance_threshold_km.")

    edge_index = np.array(edges, dtype=np.int64).T
    edge_attr = np.array(weights, dtype=np.float32)
    return edge_index, edge_attr, dist_mat
