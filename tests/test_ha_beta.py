import importlib.util
import json
from pathlib import Path
import unittest

root=Path(__file__).resolve().parents[1]
folder=root/"dist/ha-beta/custom_components/living_ui_publish"
spec=importlib.util.spec_from_file_location("revisions",folder/"revisions.py")
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
schema=json.loads((folder/"design.schema.json").read_text())
design=json.loads((root/"design.json").read_text())
def release(d=design, rev="0123456789abcdef"):
    return json.dumps({"source_revision":rev,"renderer_version":m.RENDERER,"design":d})

class Beta(unittest.TestCase):
    def test_revision_and_rollback(self):
        a=m.parse_release(release(),schema)
        first=m.transition(m.empty(),"empty",a)
        with self.assertRaises(ValueError):
            m.transition(first,"empty",a)
        second=m.transition(first,first["revision"],m.parse_release(release(rev="fedcba9876543210"),schema))
        restored=m.transition(second,second["revision"],rollback=True)
        self.assertEqual(restored["current"],a)
        self.assertNotEqual(restored["revision"],first["revision"])
        self.assertEqual(m.status(restored)["previous_source_revision"],"fedcba9876543210")
    def test_invalid(self):
        for raw in ["{}",release().replace(m.RENDERER,"wrong"),release().replace('"radius": 16','"radius": 999')," "*128001]:
            with self.assertRaises(ValueError):
                m.parse_release(raw,schema)
    def test_rollback_empty(self):
        with self.assertRaises(ValueError):
            m.transition(m.empty(),"empty",rollback=True)
    def test_power_brief_bindings(self):
        b={"card_id":"battery","bindings":{"soc":"sensor.example_soc","net":"sensor.example_net","charge_allowed":"binary_sensor.example_allowed"}}
        self.assertEqual(m.parse_power_brief(json.dumps(b)),b)
        self.assertIsNone(m.parse_power_brief("null"))
        for bindings in [{"soc":"switch.example","net":"sensor.net"},{"soc":"sensor.soc"},{"soc":"sensor.soc","net":"sensor.net","unexpected":"sensor.other"}]:
            with self.assertRaises(ValueError):
                m.parse_power_brief(json.dumps({"card_id":"battery","bindings":bindings}))
    def test_duplicate_cards(self):
        d=json.loads(json.dumps(design))
        d["cards"].append(d["cards"][0])
        with self.assertRaises(ValueError):
            m.parse_release(release(d),schema)

if __name__=="__main__":unittest.main()
