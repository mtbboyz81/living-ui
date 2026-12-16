// Transport-neutral, draft-only Living UI tool service. No network or device access.
// Storage must implement read(), write(design, expected), history(), restore(target, expected).
// The write and restore methods MUST enforce atomic compare-and-swap and durable history.
import { designSchema, themeSchema, cardSchema, designErrors, validate, mergeTheme,
  demoStates, derive, climateState, seatState, seatKeys, toDashboard, patchAppearance, VERSION } from './model.mjs';

const object=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const revision={type:'string',pattern:'^[a-f0-9]{16}$',description:'Exact saved revision from read_design'};
const id={type:'string',pattern:'^[a-z][a-z0-9_-]{0,63}$'};
const scenes=['charge','discharge','idle','low','critical','missing'];
const scene={type:'string',enum:scenes};
const soc={type:'number',minimum:0,maximum:100};

export function createDesignService(storage) {
  for(const method of ['read','write','history','restore'])
    if(typeof storage?.[method]!=='function') throw Error('Missing storage method: '+method);
  async function read() {
    const snapshot=await storage.read();
    const errors=designErrors(snapshot.design);
    if(errors.length) throw Error(errors.join('; '));
    if(!/^[a-f0-9]{16}$/.test(snapshot.revision)) throw Error('Invalid stored revision');
    return structuredClone(snapshot);
  }
  async function edit(expected, change) {
    const current=await read();
    if(current.revision!==expected) throw Error('Revision conflict: read the design again before writing.');
    const draft=structuredClone(current.design);
    change(draft);
    const errors=designErrors(draft);
    if(errors.length) throw Error(errors.join('; '));
    // A second check inside the storage transaction is mandatory.
    return storage.write(draft,expected);
  }
  const card=(draft,key)=>{
    const found=draft.cards.find(c=>c.id===key);
    if(!found) throw Error('Unknown card: '+key);
    return found;
  };
  const summary=(c,states)=>{
    if(c.kind==='climate') return climateState(c,states);
    if(c.kind==='seats') return Object.fromEntries(seatKeys.map(k=>[k,seatState(c.seats?.[k],states)]));
    if(c.kind==='overlay') return {hotspots:c.hotspots??[],simulated:true};
    return derive(c,states);
  };
  const entries=[
    ['read_design','Read the saved draft and revision.',object(),true,read],
    ['get_design_schema','Read the current design schema.',object(),true,()=>designSchema],
    ['validate_design','Validate a proposed design without saving.',object({design:designSchema},['design']),true,a=>{
      const errors=designErrors(a.design);return {valid:!errors.length,errors};
    }],
    ['patch_theme','Update draft appearance only, using the exact revision.',object({patch:themeSchema,revision},['patch','revision']),false,a=>
      edit(a.revision,d=>{d.theme=mergeTheme(d.theme,a.patch);})],
    ['patch_appearance','Edit global or card-scoped appearance without changing bindings; clear removes overrides.',object({patch:themeSchema,card_id:id,clear:{type:'array',maxItems:64,items:{type:'string',enum:Object.keys(themeSchema.properties)}},revision},['patch','revision']),false,a=>
      edit(a.revision,d=>{const target=a.card_id?card(d,a.card_id):d;target.theme=patchAppearance(target.theme,a.patch,a.clear??[]);})],
    ['set_card_layout','Change a draft card width without changing equipment bindings.',object({id,columns:{type:'integer',enum:[6,12]},revision},['id','columns','revision']),false,a=>
      edit(a.revision,d=>{card(d,a.id).layout={columns:a.columns};})],
    ['replace_design','Replace the complete validated draft; never deploys.',object({design:designSchema,revision},['design','revision']),false,a=>
      edit(a.revision,d=>{d.schemaVersion=a.design.schemaVersion;d.theme=structuredClone(a.design.theme);d.cards=structuredClone(a.design.cards);})],
    ['simulate_design','Return simulated component states for the saved draft. This is not a live vehicle reading or rendered screenshot.',object({scene,soc},['scene']),true,async a=>{
      const current=await read(),states=demoStates(a.scene,a.soc??72);
      return {simulated:true,revision:current.revision,scene:a.scene,cards:current.design.cards.map(c=>({id:c.id,kind:c.kind,label:c.label,state:summary(c,states)}))};
    }],
    ['list_revisions','List saved draft history.',object(),true,()=>storage.history()],
    ['restore_revision','Restore a prior draft while retaining history. Requires the current revision.',object({target:revision,revision},['target','revision']),false,async a=>{
      const current=await read();
      if(current.revision!==a.revision) throw Error('Revision conflict: read the design again before writing.');
      return storage.restore(a.target,a.revision);
    }],
    ['export_dashboard','Export the current draft as Home Assistant dashboard configuration; does not deploy.',object(),true,async()=>{
      const current=await read();return {revision:current.revision,dashboard:toDashboard(current.design)};
    }]
  ];
  const tools=entries.map(([name,description,inputSchema,readOnly])=>({name,description,inputSchema,annotations:{readOnlyHint:readOnly}}));
  async function call(name,args={}) {
    const tool=entries.find(t=>t[0]===name);
    if(!tool) throw Error('Unknown design tool: '+name);
    const errors=validate(tool[2],args);
    if(errors.length) throw Error(errors.join('; '));
    return structuredClone(await tool[4](args));
  }
  return {version:VERSION,tools:structuredClone(tools),call};
}
