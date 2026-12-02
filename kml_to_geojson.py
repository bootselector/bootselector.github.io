import glob
import json
import os
import re
import xml.etree.ElementTree as ET

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INPUT_DIR = os.path.join(BASE_DIR, "kml")
OUTPUT_DIR = os.path.join(BASE_DIR, "geojson")
os.makedirs(OUTPUT_DIR, exist_ok=True)

for filepath in glob.glob(os.path.join(INPUT_DIR, "*.kml")):
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            xml_text = f.read().lstrip()
        root = ET.fromstring(xml_text)
    except Exception as e:
        print(f"パースエラー: {os.path.basename(filepath)} -> {e}")
        continue

    # KMLの名前空間を自動取得
    ns_uri = root.tag[1:].split("}")[0] if "}" in root.tag else ""
    ns = {"kml": ns_uri} if ns_uri else {}

    def find_all(elem, tag):
        return (
            elem.findall(f".//kml:{tag}", ns) if ns else elem.findall(f".//{tag}")
        )

    def find_one(elem, tag):
        return elem.find(f".//kml:{tag}", ns) if ns else elem.find(f".//{tag}")

    features = []

    for pm in find_all(root, "Placemark"):
        name_el = find_one(pm, "name")
        desc_el = find_one(pm, "description")
        name = name_el.text.strip() if name_el is not None and name_el.text else ""
        desc = desc_el.text.strip() if desc_el is not None and desc_el.text else ""

        # Point（アイコン・山頂など）の抽出
        point_el = find_one(pm, "Point")
        if point_el is not None:
            coord_el = find_one(point_el, "coordinates")
            if coord_el is not None and coord_el.text:
                parts = coord_el.text.strip().split(",")
                coords = [float(parts[0]), float(parts[1])]
                features.append({
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": coords},
                    "properties": {"name": name, "description": desc},
                })

        # LineString（ルート軌跡）の抽出
        line_el = find_one(pm, "LineString")
        if line_el is not None:
            coord_el = find_one(line_el, "coordinates")
            if coord_el is not None and coord_el.text:
                coords = []
                for token in coord_el.text.strip().split():
                    parts = token.split(",")
                    coords.append([float(parts[0]), float(parts[1])])
                features.append({
                    "type": "Feature",
                    "geometry": {"type": "LineString", "coordinates": coords},
                    "properties": {"name": name, "description": desc},
                })

    geojson = {"type": "FeatureCollection", "features": features}

    base_name = os.path.splitext(os.path.basename(filepath))[0]
    out_path = os.path.join(OUTPUT_DIR, f"{base_name}.geojson")

    formatted = json.dumps(geojson, ensure_ascii=False, indent=2)
    # 座標ペア [数値, 数値] を [数値,数値] に1行化
    formatted = re.sub(
        r"\[\s+(-?\d+(?:\.\d+)?),\s+(-?\d+(?:\.\d+)?)\s+\]",
        r"[\1,\2]",
        formatted,
    )

    with open(out_path, "w", encoding="utf-8") as f:
        f.write(formatted + "\n")

print("変換完了")