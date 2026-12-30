"""Refresh the web-only relationship graph from the public VNDB dump. Requires Python 3.14+."""
import argparse
from compression import zstd
from datetime import date
import json
from pathlib import Path
import re
import tarfile
from urllib.request import urlopen

TARGET = Path(__file__).resolve().parents[1]/"public"/"producer-relations.json"
SOURCE = "https://dl.vndb.org/dump/vndb-db-latest.tar.zst"
REVERSE = {"sub": "par", "imp": "ipa", "spa": "ori", "new": "old"}
TABLES = {"db/producers": "id type lang name latin alias description",
          "db/producers_relations": "id pid relation"}


def read_tables(stream):
    # The relevant tables are near the start. Stop before downloading the remainder.
    wanted = set(TABLES) | {name+".header" for name in TABLES} | {"TIMESTAMP"}
    tables = {}
    with zstd.open(stream, "rb") as raw, tarfile.open(fileobj=raw, mode="r|") as archive:
        for member in archive:
            if member.name not in wanted or not member.isfile():
                continue
            tables[member.name] = archive.extractfile(member).read().decode("utf8")
            if wanted == tables.keys():
                break
    for name, columns in TABLES.items():
        if tables[name+".header"].split() != columns.split():
            raise ValueError("Unexpected VNDB columns for "+name)
    return tables


def unescape(text):
    if text == r"\N":
        return ""
    escapes = {"n": "\n", "t": "\t", "r": "\r", "\\": "\\"}
    return re.sub(r"\\([ntr\\])", lambda m: escapes[m[1]], text)


def build_index(tables):
    stamp = date.fromisoformat(tables["TIMESTAMP"].strip()[:10]).isoformat()
    links = {}
    ids = set()
    for line in tables["db/producers_relations"].split("\n"):
        if not line:
            continue
        a, b, kind = line.split("\t")
        if a == b or (a, b) in links or not all(re.fullmatch(r"p[1-9]\d*", s) for s in (a,b)):
            raise ValueError("Invalid or duplicate producer relationship")
        links[a, b] = kind
        ids.update((a, b))
    edges = []
    for (a, b), kind in links.items():
        if kind in REVERSE:
            if links.get((b, a)) != REVERSE[kind]:
                raise ValueError(f"Missing reverse relationship for {a} → {b}")
            edges.append([a, kind, b])
    if not edges or len(links) != len(edges)*2:
        raise ValueError("Incomplete or unknown producer relationships")
    nodes = {}
    for line in tables["db/producers"].split("\n"):
        if not line:
            continue
        pid, kind, lang, name, latin, aliases, _ = line.split("\t")
        if pid in ids:
            name, latin = unescape(name), unescape(latin)
            nodes[pid] = [latin or name, name if latin and latin != name else "", kind, lang, unescape(aliases)]
    if ids != nodes.keys():
        raise ValueError("Missing producers")
    return {"source": "https://dl.vndb.org/dump/", "date": stamp, "license": "ODbL-1.0 / DbCL-1.0",
            "nodes": nodes, "edges": edges}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Read a local VNDB database .tar.zst instead")
    args = parser.parse_args()
    with (args.archive.open("rb") if args.archive else urlopen(SOURCE,timeout=60)) as source:
        data = build_index(read_tables(source))
    temp = TARGET.with_suffix(".json.tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, separators=(",",":"))+"\n", encoding="utf8")
    temp.replace(TARGET)
    print(data["date"],len(data["nodes"]),"producers,",len(data["edges"]),"relationships")
