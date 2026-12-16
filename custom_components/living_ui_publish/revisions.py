"""Local beta-only release state, independent of Home Assistant."""
import copy
import json
import re
import uuid
from jsonschema import Draft7Validator

MAX_BYTES = 128_000
RENDERER = "0.2.0-beta.1"
REV = re.compile(r"^[a-f0-9]{16}$")
def parse_release(raw, schema):
    if not isinstance(raw, str) or len(raw.encode("utf-8")) > MAX_BYTES:
        raise ValueError("Release exceeds size limit")
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("Duplicate JSON key")
            result[key] = value
        return result
    def bad_constant(_):
        raise ValueError("Nonfinite JSON value")
    item = json.loads(raw, object_pairs_hook=unique, parse_constant=bad_constant)
    if not isinstance(item, dict) or set(item) != {"source_revision", "renderer_version", "design"}:
        raise ValueError("Invalid release envelope")
    if not isinstance(item["source_revision"], str) or not REV.fullmatch(item["source_revision"]):
        raise ValueError("Invalid source revision")
    if item["renderer_version"] != RENDERER:
        raise ValueError("Renderer version mismatch")
    design = item["design"]
    if not Draft7Validator(schema).is_valid(design):
        raise ValueError("Invalid design schema")
    ids = set()
    for card in design["cards"]:
        if card["id"] in ids:
            raise ValueError("Duplicate card ID")
        ids.add(card["id"])
        kind = card["kind"]
        if kind == "seats" and (not card.get("seats") or any(k in card for k in ("tap", "hotspots", "climateEntity"))):
            raise ValueError("Invalid seat definition")
        if kind != "seats" and "seats" in card:
            raise ValueError("Unexpected seat map")
        if kind == "overlay":
            if not card.get("artwork") or "hotspots" not in card:
                raise ValueError("Invalid overlay")
            # First beta supports only embedded artwork; no externally loaded files.
            if card["artwork"] != "builtin:van":
                raise ValueError("Only built-in artwork supported")
            hot_ids = [h["id"] for h in card["hotspots"]]
            if len(set(hot_ids)) != len(hot_ids):
                raise ValueError("Duplicate hotspot")
        elif kind == "climate":
            if not card.get("climateEntity"):
                raise ValueError("Missing climate entity")
        elif kind != "seats" and not any(k in card for k in ("fill", "value", "activity")):
            raise ValueError("Missing binding")
        if kind != "climate" and card.get("mode") == "proportional" and not card.get("fill"):
            raise ValueError("Missing proportional binding")
        if card.get("max",100) <= card.get("min",0) or card.get("critical",10) > card.get("low",20):
            raise ValueError("Invalid thresholds")
        for action in [card.get("tap"), *(h.get("tap") for h in card.get("hotspots", []))]:
            if action and action["action"] == "navigate":
                raise ValueError("Navigation not supported by first beta")
    return item

def transition(state, expected, release=None, rollback=False):
    """Compare-and-swap with a fresh local revision even after rollback."""
    if expected != state["revision"]:
        raise ValueError("Local revision conflict; read status again")
    target = state["previous"] if rollback else release
    if target is None:
        raise ValueError("No release available")
    return {"revision": uuid.uuid4().hex, "current": copy.deepcopy(target),
            "previous": copy.deepcopy(state["current"])}

def empty():
    return {"revision": "empty", "current": None, "previous": None}

def status(state):
    return {"channel":"beta", "revision":state["revision"],
            "source_revision": (state["current"] or {}).get("source_revision"),
            "previous_source_revision": (state["previous"] or {}).get("source_revision"),
            "renderer_version":RENDERER}

# Read-only, local power brief bindings. No device-specific IDs in the distribution.
POWER_FIELDS = frozenset(("soc","net","energy","capacity","voltage","current","temperature","charge_allowed","cell_delta","health","solar","alternator","shore","engine","charge_today","discharge_today","solar_today","alternator_today","shore_today","solar_remaining","solar_tomorrow","accounting"))
def parse_power_brief(raw):
    if not isinstance(raw,str) or len(raw.encode("utf-8")) > 8192:
        raise ValueError("Invalid power brief size")
    item=json.loads(raw)
    if item is None:
        return None
    if not isinstance(item,dict) or set(item)!={"card_id","bindings"}:
        raise ValueError("Invalid power brief")
    if not isinstance(item["card_id"],str) or not re.fullmatch(r"[a-z][a-z0-9_-]{0,63}",item["card_id"]):
        raise ValueError("Invalid card ID")
    bindings=item["bindings"]
    if not isinstance(bindings,dict) or not {"soc","net"}.issubset(bindings) or not set(bindings)<=POWER_FIELDS:
        raise ValueError("Invalid power brief bindings")
    for value in bindings.values():
        if not isinstance(value,str) or not re.fullmatch(r"(sensor|binary_sensor)\.[a-z0-9_]+",value):
            raise ValueError("Only read-only sensor bindings permitted")
    return item
