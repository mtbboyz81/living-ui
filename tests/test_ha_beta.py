import importlib.util
import json
from pathlib import Path
import unittest
import asyncio
from types import SimpleNamespace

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
    def test_local_appearance_revision(self):
        initial=m.transition(m.empty(),"empty",m.parse_release(release(),schema))
        card_id=initial["current"]["design"]["cards"][0]["id"]
        next_state=m.patch_beta_appearance(initial,initial["revision"],json.dumps({"card_id":card_id,"patch":{"detailTextureStrength":0.2,"preconditionWidth":21,"preconditionIdleIcon":"power"}}),schema)
        self.assertNotEqual(initial["revision"],next_state["revision"])
        self.assertEqual(next_state["current"]["source_revision"],initial["current"]["source_revision"])
        self.assertEqual(next_state["previous"],initial["current"])
        before=initial["current"]["design"]
        after=next_state["current"]["design"]
        self.assertEqual(before["theme"],after["theme"])
        self.assertEqual(before["cards"][1:],after["cards"][1:])
        self.assertEqual({k:v for k,v in before["cards"][0].items() if k!="theme"},{k:v for k,v in after["cards"][0].items() if k!="theme"})
        self.assertEqual(after["cards"][0]["theme"]["detailTextureStrength"],0.2)
        cleared=m.patch_beta_appearance(next_state,next_state["revision"],json.dumps({"card_id":card_id,"patch":{},"clear":["detailTextureStrength"]}),schema)
        self.assertNotIn("detailTextureStrength",cleared["current"]["design"]["cards"][0]["theme"])
        self.assertEqual(m.transition(next_state,next_state["revision"],rollback=True)["current"],initial["current"])
        for invalid in [{"patch":{"preconditionWidth":200}},{"patch":{"climateEntity":"climate.other"}},{"patch":{"textureOpacity":0.3},"card_id":"unknown"},{"patch":{},"clear":["climateEntity"]}]:
            with self.assertRaises(ValueError):
                m.patch_beta_appearance(next_state,next_state["revision"],json.dumps(invalid),schema)
        with self.assertRaises(ValueError):
            m.patch_beta_appearance(next_state,initial["revision"],json.dumps({"patch":{"radius":18}}),schema)
        with self.assertRaises(ValueError):
            m.patch_beta_appearance(next_state,next_state["revision"],'{"patch":{"iconScale":NaN}}',schema)

    def test_spatial_revision(self):
        fixture=json.loads(json.dumps(design))
        fixture["cards"].append({"id":"seat-climate-test","label":"Cabin","kind":"seats","seats":{"driver":{"heat":"sensor.demo_heat","vent":"sensor.demo_vent","source":"request"}}})
        initial=m.transition(m.empty(),"empty",m.parse_release(release(fixture),schema))
        card_id="seat-climate-test"
        def edit(state,patch,clear=[]):
            return m.patch_beta_appearance(state,state["revision"],json.dumps({"card_id":card_id,"patch":patch,"clear":clear}),schema)
        first=edit(initial,{"spatialControls":{"defaults":{"iconStroke":2},"engine":{"width":24,"offsetY":-3},"precondition":{"height":36}}})
        second=edit(first,{"spatialControls":{"engine":{"offsetY":-1}}})
        fields=next(c for c in second["current"]["design"]["cards"] if c["id"]==card_id)["theme"]["spatialControls"]
        self.assertEqual(fields["engine"],{"width":24,"offsetY":-1})
        self.assertEqual(fields["precondition"],{"height":36})
        self.assertEqual(fields["defaults"],{"iconStroke":2})
        third=edit(second,{},["spatialControls.engine.offsetY"])
        fields=next(c for c in third["current"]["design"]["cards"] if c["id"]==card_id)["theme"]["spatialControls"]
        self.assertEqual(fields["engine"],{"width":24})
        self.assertEqual(m.transition(second,second["revision"],rollback=True)["current"],first["current"])
        for bad in [{"engine":{"service":"switch.turn_on"}},{"engine":{"slot":"invalid"}},{"engine":{"width":100}},{"constructor":{"width":20}}]:
            with self.assertRaises(ValueError):
                edit(second,{"spatialControls":bad})
        with self.assertRaises(ValueError):
            m.patch_beta_appearance(second,initial["revision"],json.dumps({"patch":{"spatialControls":{"engine":{"width":25}}}}),schema)
        with self.assertRaises(ValueError):
            edit(second,{},["spatialControls.engine.service"])

    def test_duplicate_cards(self):
        d=json.loads(json.dumps(design))
        d["cards"].append(d["cards"][0])
        with self.assertRaises(ValueError):
            m.parse_release(release(d),schema)

    def test_mobile_payload_separates_engineering_metadata(self):
        state=m.transition(m.empty(),"empty",m.parse_release(release(),schema))
        state["previous"]={"secret":"not for mobile"}
        result=m.mobile_payload(state,{"card_id":"battery","bindings":{}})
        self.assertEqual(set(result),{"status","release","power_brief"})
        self.assertEqual(set(result["release"]),{"renderer_version","design"})
        self.assertEqual(set(result["status"]),{"revision","renderer_version"})
        self.assertEqual(result["release"]["design"],design)
        self.assertIsNone(m.mobile_payload(m.empty(),None)["release"])

    def test_vehicle_defaults_preserve_existing_preferences(self):
        class Store:
            def __init__(self,data):self.data=data;self.writes=0
            async def async_set_item(self,key,value):self.data[key]=value;self.writes+=1
        system=Store({"core":{"default_panel":"home","other":123}})
        stores={k:Store({"core":{"default_panel":"old","sidebar":["a"]}}) for k in ("regular","admin","inactive","system")}
        users=[SimpleNamespace(id=k,is_active=k!="inactive",system_generated=k=="system",is_admin=k=="admin") for k in stores]
        async def user_store(id):return stores[id]
        async def run():return await m.apply_mobile_defaults(system,users,user_store,"living-ui-beta")
        self.assertEqual(asyncio.run(run()),{"system_default":"living-ui-beta","regular_users_confirmed":1})
        self.assertEqual(system.data["core"],{"default_panel":"living-ui-beta","other":123})
        self.assertEqual(stores["regular"].data["core"],{"default_panel":"living-ui-beta","sidebar":["a"]})
        for k in ("admin","inactive","system"):self.assertEqual(stores[k].writes,0)
        asyncio.run(run())
        self.assertEqual(system.writes,1);self.assertEqual(stores["regular"].writes,1)

if __name__=="__main__":unittest.main()
