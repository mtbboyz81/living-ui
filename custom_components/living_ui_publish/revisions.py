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

def patch_beta_appearance(state, expected, raw, schema):
    """Patch only the installed design's theme, with the same revision gate as publication."""
    if expected != state["revision"]:
        raise ValueError("Local revision conflict; read status again")
    if state["current"] is None:
        raise ValueError("No published design")
    if not isinstance(raw, str) or len(raw.encode("utf-8")) > 8192:
        raise ValueError("Invalid appearance patch size")
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("Duplicate JSON key")
            result[key] = value
        return result
    def bad_constant(_):
        raise ValueError("Nonfinite JSON value")
    edit = json.loads(raw, object_pairs_hook=unique, parse_constant=bad_constant)
    theme_schema = schema["properties"]["theme"]
    if not isinstance(edit, dict) or not set(edit) <= {"card_id", "patch", "clear"} or "patch" not in edit:
        raise ValueError("Invalid appearance edit")
    patch = edit["patch"]
    clear = edit.get("clear", [])
    if not Draft7Validator(theme_schema).is_valid(patch):
        raise ValueError("Invalid appearance properties")
    if not isinstance(clear, list) or len(clear) > 64 or any(not isinstance(k, str) or k not in theme_schema["properties"] for k in clear):
        raise ValueError("Invalid appearance reset")
    if not patch and not clear:
        raise ValueError("Empty appearance edit")
    release = copy.deepcopy(state["current"])
    target = release["design"]
    if "card_id" in edit:
        card_id = edit["card_id"]
        if not isinstance(card_id, str):
            raise ValueError("Invalid card ID")
        target = next((c for c in target["cards"] if c["id"] == card_id), None)
        if target is None:
            raise ValueError("Unknown card ID")
    theme = target.setdefault("theme", {})
    for key in clear:
        theme.pop(key, None)
    for key, value in patch.items():
        theme[key] = {**theme.get(key, {}), **value} if key == "palette" else value
    # Validate the complete document, not just the edited fields.
    validated = parse_release(json.dumps(release, allow_nan=False), schema)
    if validated == state["current"]:
        return state
    return transition(state, expected, validated)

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


# Independent desktop design: reuse the established card/theme contract and
# native revision mechanism. No modifications to mobile release or power bindings.
DESKTOP_SPANS = (3, 4, 6, 8, 12)

def parse_desktop_profile(raw, schema):
    if not isinstance(raw, str) or len(raw.encode("utf-8")) > MAX_BYTES:
        raise ValueError("Desktop profile exceeds size limit")
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("Duplicate JSON key")
            result[key] = value
        return result
    def bad_constant(_):
        raise ValueError("Nonfinite JSON value")
    profile = json.loads(raw, object_pairs_hook=unique, parse_constant=bad_constant)
    if not isinstance(profile, dict) or set(profile) != {"design", "spans"}:
        raise ValueError("Invalid desktop profile")
    parse_release(json.dumps({"source_revision":"0000000000000000",
        "renderer_version":RENDERER,"design":profile["design"]}, allow_nan=False), schema)
    spans = profile["spans"]
    cards = profile["design"]["cards"]
    if not isinstance(spans, dict) or set(spans) != {c["id"] for c in cards}:
        raise ValueError("Desktop layout must specify every card exactly once")
    if any(type(v) is not int or v not in DESKTOP_SPANS for v in spans.values()):
        raise ValueError("Invalid desktop card width")
    for c in cards:
        if c.get("tap", {}).get("action", "none") != "none" or any(
            h.get("tap", {}).get("action", "none") != "none" for h in c.get("hotspots", [])):
            raise ValueError("Desktop cards cannot define actions")
    return profile

def empty_desktop():
    return {"revision":"empty","current":None,"previous":None,"can_restore":False}

def desktop_transition(state, expected, profile=None, rollback=False):
    if expected != state["revision"]:
        raise ValueError("Desktop revision conflict; refresh before editing")
    if rollback and not state["can_restore"]:
        raise ValueError("No previous desktop revision")
    target = state["previous"] if rollback else profile
    if not rollback and target is None:
        raise ValueError("Missing desktop profile")
    if target == state["current"]:
        return state
    return {"revision":uuid.uuid4().hex,"current":copy.deepcopy(target),
        "previous":copy.deepcopy(state["current"]),"can_restore":True}


def mobile_payload(state, brief):
    current = state["current"]
    release = None if current is None else {
        "renderer_version": current["renderer_version"], "design": current["design"]}
    return {"status":{"revision":state["revision"],"renderer_version":RENDERER},
            "release":release,"power_brief":brief}

async def apply_mobile_defaults(system, users, user_store, panel):
    """Explicit admin action using native frontend stores, not file edits.

    System default covers new accounts; existing active human non-admin accounts
    get an explicit preference. Never change administrator personal settings.
    """
    def core(store):
        value = store.data.get("core")
        if value is None:
            return {}
        if not isinstance(value, dict):
            raise ValueError("Unexpected native frontend preferences")
        return value

    targets = []
    system_core = core(system)
    for user in users:
        if user.is_active and not user.system_generated and not user.is_admin:
            store = await user_store(user.id)
            targets.append((store, core(store)))
    if system_core.get("default_panel") != panel:
        await system.async_set_item("core", {**system_core, "default_panel":panel})
    for store, value in targets:
        if value.get("default_panel") != panel:
            await store.async_set_item("core", {**value, "default_panel":panel})
    confirmed = sum(core(store).get("default_panel") == panel for store, _ in targets)
    if core(system).get("default_panel") != panel or confirmed != len(targets):
        raise ValueError("Native default readback mismatch")
    return {"system_default":panel,"regular_users_confirmed":confirmed}
