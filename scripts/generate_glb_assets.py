"""Generate genuine binary glTF 2.0 (.glb) multi-part 3D assets for Rithi & Krithi.

Creates lightweight, PBR-textured, smooth-normal GLB models with named
hierarchical nodes so React Three Fiber can animate articulated parts
(e.g. treasure chest lid & lock, hinged library book covers, cake tiers).
"""

import json
import math
import os
import struct
from typing import Dict, List, Tuple


Vec3 = Tuple[float, float, float]


class MeshBuilder:
    def __init__(self) -> None:
        self.positions: List[float] = []
        self.normals: List[float] = []
        self.indices: List[int] = []

    def add_triangle(self, a: Vec3, b: Vec3, c: Vec3) -> None:
        ux, uy, uz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
        vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
        nx = uy * vz - uz * vy
        ny = uz * vx - ux * vz
        nz = ux * vy - uy * vx
        length = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
        n = (nx / length, ny / length, nz / length)
        base = len(self.positions) // 3
        for p in (a, b, c):
            self.positions.extend(p)
            self.normals.extend(n)
        self.indices.extend([base, base + 1, base + 2])

    def add_quad(self, a: Vec3, b: Vec3, c: Vec3, d: Vec3) -> None:
        self.add_triangle(a, b, c)
        self.add_triangle(a, c, d)

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
    ) -> None:
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        p = [
            (cx - hx, cy - hy, cz + hz),  # 0 front-bl
            (cx + hx, cy - hy, cz + hz),  # 1 front-br
            (cx + hx, cy + hy, cz + hz),  # 2 front-tr
            (cx - hx, cy + hy, cz + hz),  # 3 front-tl
            (cx - hx, cy - hy, cz - hz),  # 4 back-bl
            (cx + hx, cy - hy, cz - hz),  # 5 back-br
            (cx + hx, cy + hy, cz - hz),  # 6 back-tr
            (cx - hx, cy + hy, cz - hz),  # 7 back-tl
        ]
        self.add_quad(p[0], p[1], p[2], p[3])  # front
        self.add_quad(p[5], p[4], p[7], p[6])  # back
        self.add_quad(p[4], p[0], p[3], p[7])  # left
        self.add_quad(p[1], p[5], p[6], p[2])  # right
        self.add_quad(p[3], p[2], p[6], p[7])  # top
        self.add_quad(p[4], p[5], p[1], p[0])  # bottom

    def add_cylinder(
        self,
        cx: float,
        cy: float,
        cz: float,
        r_bottom: float,
        r_top: float,
        height: float,
        segments: int = 28,
        cap_top: bool = True,
        cap_bottom: bool = True,
    ) -> None:
        hy = height * 0.5
        base = len(self.positions) // 3
        for i in range(segments + 1):
            theta = (i / segments) * math.tau
            ct, st = math.cos(theta), math.sin(theta)
            # outward normal for sloped cylinder
            dr = r_bottom - r_top
            slope_len = math.sqrt(height * height + dr * dr) or 1.0
            nr = height / slope_len
            ny = dr / slope_len
            self.positions.extend([cx + r_bottom * ct, cy - hy, cz + r_bottom * st])
            self.normals.extend([ct * nr, ny, st * nr])
            self.positions.extend([cx + r_top * ct, cy + hy, cz + r_top * st])
            self.normals.extend([ct * nr, ny, st * nr])

        for i in range(segments):
            i0 = base + i * 2
            i1 = i0 + 1
            i2 = i0 + 2
            i3 = i0 + 3
            self.indices.extend([i0, i2, i3, i0, i3, i1])

        if cap_top and r_top > 0:
            center_idx = len(self.positions) // 3
            self.positions.extend([cx, cy + hy, cz])
            self.normals.extend([0.0, 1.0, 0.0])
            ring_start = len(self.positions) // 3
            for i in range(segments + 1):
                theta = (i / segments) * math.tau
                self.positions.extend(
                    [cx + r_top * math.cos(theta), cy + hy, cz + r_top * math.sin(theta)]
                )
                self.normals.extend([0.0, 1.0, 0.0])
            for i in range(segments):
                self.indices.extend([center_idx, ring_start + i + 1, ring_start + i])

        if cap_bottom and r_bottom > 0:
            center_idx = len(self.positions) // 3
            self.positions.extend([cx, cy - hy, cz])
            self.normals.extend([0.0, -1.0, 0.0])
            ring_start = len(self.positions) // 3
            for i in range(segments + 1):
                theta = (i / segments) * math.tau
                self.positions.extend(
                    [cx + r_bottom * math.cos(theta), cy - hy, cz + r_bottom * math.sin(theta)]
                )
                self.normals.extend([0.0, -1.0, 0.0])
            for i in range(segments):
                self.indices.extend([center_idx, ring_start + i, ring_start + i + 1])

    def add_torus(
        self,
        cx: float,
        cy: float,
        cz: float,
        major_r: float,
        minor_r: float,
        major_seg: int = 32,
        minor_seg: int = 12,
    ) -> None:
        base = len(self.positions) // 3
        for i in range(major_seg + 1):
            u = (i / major_seg) * math.tau
            cu, su = math.cos(u), math.sin(u)
            for j in range(minor_seg + 1):
                v = (j / minor_seg) * math.tau
                cv, sv = math.cos(v), math.sin(v)
                r = major_r + minor_r * cv
                px = cx + r * cu
                py = cy + minor_r * sv
                pz = cz + r * su
                nx = cv * cu
                ny = sv
                nz = cv * su
                self.positions.extend([px, py, pz])
                self.normals.extend([nx, ny, nz])
        stride = minor_seg + 1
        for i in range(major_seg):
            for j in range(minor_seg):
                a = base + i * stride + j
                b = a + stride
                c = b + 1
                d = a + 1
                self.indices.extend([a, b, c, a, c, d])

    def add_sphere(
        self,
        cx: float,
        cy: float,
        cz: float,
        radius: float,
        rings: int = 12,
        sectors: int = 18,
    ) -> None:
        base = len(self.positions) // 3
        for r in range(rings + 1):
            phi = (r / rings) * math.pi
            sp, cp = math.sin(phi), math.cos(phi)
            for s in range(sectors + 1):
                theta = (s / sectors) * math.tau
                ct, st = math.cos(theta), math.sin(theta)
                nx, ny, nz = sp * ct, cp, sp * st
                self.positions.extend([cx + radius * nx, cy + radius * ny, cz + radius * nz])
                self.normals.extend([nx, ny, nz])
        stride = sectors + 1
        for r in range(rings):
            for s in range(sectors):
                a = base + r * stride + s
                b = a + stride
                c = b + 1
                d = a + 1
                self.indices.extend([a, d, c, a, c, b])

    def add_arch_pillar(
        self,
        span_w: float,
        height: float,
        thickness: float,
        arch_segs: int = 18,
    ) -> None:
        half_w = span_w * 0.5
        col_h = height * 0.58
        self.add_box(-half_w, col_h * 0.5, 0, thickness, col_h, thickness)
        self.add_box(half_w, col_h * 0.5, 0, thickness, col_h, thickness)
        # Base plinths
        self.add_box(-half_w, 0.14, 0, thickness * 1.45, 0.28, thickness * 1.45)
        self.add_box(half_w, 0.14, 0, thickness * 1.45, 0.28, thickness * 1.45)
        # Semicircular arch voussoirs
        inner_r = half_w - thickness * 0.4
        outer_r = half_w + thickness * 0.4
        hz = thickness * 0.48
        for i in range(arch_segs):
            a0 = (i / arch_segs) * math.pi
            a1 = ((i + 1) / arch_segs) * math.pi
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            # Front, back, outer, inner
            p_in0_f = (inner_r * c0, col_h + inner_r * s0, hz)
            p_out0_f = (outer_r * c0, col_h + outer_r * s0, hz)
            p_in1_f = (inner_r * c1, col_h + inner_r * s1, hz)
            p_out1_f = (outer_r * c1, col_h + outer_r * s1, hz)
            p_in0_b = (inner_r * c0, col_h + inner_r * s0, -hz)
            p_out0_b = (outer_r * c0, col_h + outer_r * s0, -hz)
            p_in1_b = (inner_r * c1, col_h + inner_r * s1, -hz)
            p_out1_b = (outer_r * c1, col_h + outer_r * s1, -hz)
            self.add_quad(p_in0_f, p_out0_f, p_out1_f, p_in1_f)
            self.add_quad(p_out0_b, p_in0_b, p_in1_b, p_out1_b)
            self.add_quad(p_out0_f, p_out0_b, p_out1_b, p_out1_f)
            self.add_quad(p_in0_b, p_in0_f, p_in1_f, p_in1_b)


def export_glb(
    out_path: str,
    nodes_spec: List[Dict],
    materials_spec: List[Dict],
) -> None:
    """Export a list of mesh nodes with hierarchical children into a valid GLB 2.0 file."""
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []

    def append_bytes(raw: bytes, target: int) -> int:
        offset = len(bin_chunks)
        bin_chunks.extend(raw)
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
                "target": target,
            }
        )
        return bv_idx

    for idx, spec in enumerate(nodes_spec):
        mb: MeshBuilder = spec["mesh"]
        pos_raw = struct.pack(f"<{len(mb.positions)}f", *mb.positions)
        nrm_raw = struct.pack(f"<{len(mb.normals)}f", *mb.normals)
        idx_raw = struct.pack(f"<{len(mb.indices)}I", *mb.indices)

        pos_bv = append_bytes(pos_raw, 34962)
        nrm_bv = append_bytes(nrm_raw, 34962)
        idx_bv = append_bytes(idx_raw, 34963)

        xs = mb.positions[0::3]
        ys = mb.positions[1::3]
        zs = mb.positions[2::3]
        pos_min = [min(xs), min(ys), min(zs)]
        pos_max = [max(xs), max(ys), max(zs)]

        pos_acc = len(accessors)
        accessors.append(
            {
                "bufferView": pos_bv,
                "componentType": 5126,
                "count": len(mb.positions) // 3,
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            }
        )
        nrm_acc = len(accessors)
        accessors.append(
            {
                "bufferView": nrm_bv,
                "componentType": 5126,
                "count": len(mb.normals) // 3,
                "type": "VEC3",
            }
        )
        idx_acc = len(accessors)
        accessors.append(
            {
                "bufferView": idx_bv,
                "componentType": 5125,
                "count": len(mb.indices),
                "type": "SCALAR",
            }
        )

        mesh_idx = len(meshes)
        meshes.append(
            {
                "name": spec["name"],
                "primitives": [
                    {
                        "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc},
                        "indices": idx_acc,
                        "material": spec["material"],
                    }
                ],
            }
        )
        node_entry: Dict = {
            "name": spec["name"],
            "mesh": mesh_idx,
        }
        if "translation" in spec:
            node_entry["translation"] = spec["translation"]
        nodes.append(node_entry)

    gltf = {
        "asset": {"version": "2.0", "generator": "TwoSoulsAssetPipeline/1.0"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials_spec,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_chunks)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_hdr = struct.pack("<II", len(json_bytes), 0x4E4F534A)
    bin_hdr = struct.pack("<II", len(bin_chunks), 0x004E4942)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(header)
        f.write(json_hdr)
        f.write(json_bytes)
        f.write(bin_hdr)
        f.write(bin_chunks)


def build_cake(out_path: str, frosting_rgba: List[float], accent_rgba: List[float]) -> None:
    plate = MeshBuilder()
    plate.add_cylinder(0, 0.08, 0, 1.55, 1.65, 0.14, 36)
    plate.add_cylinder(0, -0.1, 0, 0.55, 0.35, 0.25, 24)

    tiers = MeshBuilder()
    tiers.add_cylinder(0, 0.52, 0, 1.25, 1.22, 0.72, 36)
    tiers.add_cylinder(0, 1.15, 0, 0.9, 0.87, 0.58, 32)
    tiers.add_cylinder(0, 1.68, 0, 0.56, 0.53, 0.48, 28)

    trim = MeshBuilder()
    trim.add_torus(0, 0.19, 0, 1.25, 0.06, 36, 10)
    trim.add_torus(0, 0.88, 0, 0.91, 0.055, 32, 10)
    trim.add_torus(0, 1.44, 0, 0.57, 0.048, 28, 10)
    for k in range(12):
        ang = (k / 12) * math.tau
        trim.add_sphere(1.16 * math.cos(ang), 0.91, 1.16 * math.sin(ang), 0.075, 8, 12)
    for k in range(8):
        ang = (k / 8) * math.tau
        trim.add_sphere(0.82 * math.cos(ang), 1.47, 0.82 * math.sin(ang), 0.065, 8, 12)

    candles = MeshBuilder()
    for k in range(5):
        ang = (k / 5) * math.tau
        r = 0.28 if k > 0 else 0.0
        cx = r * math.cos(ang)
        cz = r * math.sin(ang)
        candles.add_cylinder(cx, 2.12, cz, 0.036, 0.032, 0.42, 14)

    materials = [
        {"name": "GoldPlate", "pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.78, 0.42, 1.0], "metallicFactor": 0.85, "roughnessFactor": 0.22}},
        {"name": "Frosting", "pbrMetallicRoughness": {"baseColorFactor": frosting_rgba, "metallicFactor": 0.05, "roughnessFactor": 0.48}},
        {"name": "AccentTrim", "pbrMetallicRoughness": {"baseColorFactor": accent_rgba, "metallicFactor": 0.45, "roughnessFactor": 0.28}},
        {"name": "Candles", "pbrMetallicRoughness": {"baseColorFactor": [1.0, 0.96, 0.88, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.35}},
    ]
    export_glb(
        out_path,
        [
            {"name": "cake_plate", "mesh": plate, "material": 0},
            {"name": "cake_tiers", "mesh": tiers, "material": 1},
            {"name": "cake_trim", "mesh": trim, "material": 2},
            {"name": "cake_candles", "mesh": candles, "material": 3},
        ],
        materials,
    )


def build_treasure_chest(out_path: str) -> None:
    base = MeshBuilder()
    base.add_box(0, 0.42, 0, 1.9, 0.82, 1.25)
    base_trim = MeshBuilder()
    base_trim.add_box(-0.92, 0.42, 0, 0.1, 0.86, 1.3)
    base_trim.add_box(0.92, 0.42, 0, 0.1, 0.86, 1.3)
    base_trim.add_box(0, 0.08, 0, 1.96, 0.14, 1.32)
    base_trim.add_box(0, 0.78, 0, 1.96, 0.1, 1.32)

    # Lid centered around its back hinge at (0, 0.82, -0.625)
    lid = MeshBuilder()
    lid.add_box(0, 0.22, 0.625, 1.92, 0.42, 1.26)
    lid.add_box(0, 0.46, 0.625, 1.62, 0.16, 1.0)

    lock = MeshBuilder()
    lock.add_box(0, 0.72, 0.66, 0.28, 0.34, 0.12)
    lock.add_torus(0, 0.88, 0.68, 0.1, 0.03, 18, 8)

    materials = [
        {"name": "VelvetWood", "pbrMetallicRoughness": {"baseColorFactor": [0.36, 0.14, 0.32, 1.0], "metallicFactor": 0.12, "roughnessFactor": 0.45}},
        {"name": "OrnateGold", "pbrMetallicRoughness": {"baseColorFactor": [0.96, 0.76, 0.36, 1.0], "metallicFactor": 0.9, "roughnessFactor": 0.22}},
    ]
    export_glb(
        out_path,
        [
            {"name": "chest_base", "mesh": base, "material": 0},
            {"name": "chest_trim", "mesh": base_trim, "material": 1},
            {"name": "chest_lid", "mesh": lid, "material": 0, "translation": [0.0, 0.82, -0.625]},
            {"name": "chest_lock", "mesh": lock, "material": 1},
        ],
        materials,
    )


def build_magic_book(out_path: str) -> None:
    spine = MeshBuilder()
    spine.add_box(0, 0, 0, 0.16, 1.35, 0.24)
    spine.add_torus(0, 0.45, 0.12, 0.09, 0.025, 14, 8)
    spine.add_torus(0, -0.45, 0.12, 0.09, 0.025, 14, 8)

    left_cover = MeshBuilder()
    left_cover.add_box(-0.48, 0, 0.04, 0.92, 1.34, 0.06)

    right_cover = MeshBuilder()
    right_cover.add_box(0.48, 0, 0.04, 0.92, 1.34, 0.06)

    pages = MeshBuilder()
    pages.add_box(-0.44, 0, 0.11, 0.82, 1.24, 0.09)
    pages.add_box(0.44, 0, 0.11, 0.82, 1.24, 0.09)

    materials = [
        {"name": "MoonLeather", "pbrMetallicRoughness": {"baseColorFactor": [0.14, 0.28, 0.46, 1.0], "metallicFactor": 0.25, "roughnessFactor": 0.42}},
        {"name": "SilverSpine", "pbrMetallicRoughness": {"baseColorFactor": [0.76, 0.86, 0.98, 1.0], "metallicFactor": 0.82, "roughnessFactor": 0.24}},
        {"name": "ParchmentPages", "pbrMetallicRoughness": {"baseColorFactor": [0.96, 0.93, 0.84, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.78}},
    ]
    export_glb(
        out_path,
        [
            {"name": "book_spine", "mesh": spine, "material": 1},
            {"name": "book_cover_left", "mesh": left_cover, "material": 0, "translation": [-0.06, 0.0, 0.0]},
            {"name": "book_cover_right", "mesh": right_cover, "material": 0, "translation": [0.06, 0.0, 0.0]},
            {"name": "book_pages", "mesh": pages, "material": 2},
        ],
        materials,
    )


def build_arch(out_path: str, stone_rgba: List[float], inlay_rgba: List[float]) -> None:
    stone = MeshBuilder()
    stone.add_arch_pillar(3.4, 4.6, 0.55, 20)
    inlay = MeshBuilder()
    inlay.add_torus(0, 2.75, 0, 1.72, 0.06, 28, 8)
    inlay.add_sphere(-1.7, 2.68, 0, 0.18, 10, 14)
    inlay.add_sphere(1.7, 2.68, 0, 0.18, 10, 14)
    inlay.add_sphere(0, 4.48, 0, 0.22, 10, 14)
    materials = [
        {"name": "ArchStone", "pbrMetallicRoughness": {"baseColorFactor": stone_rgba, "metallicFactor": 0.1, "roughnessFactor": 0.48}},
        {"name": "ArchInlay", "pbrMetallicRoughness": {"baseColorFactor": inlay_rgba, "metallicFactor": 0.82, "roughnessFactor": 0.2}},
    ]
    export_glb(
        out_path,
        [
            {"name": "arch_stone", "mesh": stone, "material": 0},
            {"name": "arch_inlay", "mesh": inlay, "material": 1},
        ],
        materials,
    )


if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(__file__), "..", "public", "models")
    build_cake(os.path.join(out_dir, "rithi-cake.glb"), [0.98, 0.82, 0.90, 1.0], [0.95, 0.72, 0.34, 1.0])
    build_cake(os.path.join(out_dir, "krithi-cake.glb"), [0.82, 0.93, 0.99, 1.0], [0.58, 0.88, 0.82, 1.0])
    build_treasure_chest(os.path.join(out_dir, "rithi-chest.glb"))
    build_magic_book(os.path.join(out_dir, "krithi-book.glb"))
    build_arch(os.path.join(out_dir, "rithi-palace-arch.glb"), [0.96, 0.90, 0.94, 1.0], [0.96, 0.78, 0.38, 1.0])
    build_arch(os.path.join(out_dir, "krithi-portal-arch.glb"), [0.74, 0.84, 0.94, 1.0], [0.32, 0.86, 0.78, 1.0])
    print("Generated GLB assets in", os.path.abspath(out_dir))
