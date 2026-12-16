// Browser agent adapter; no direct credentials, device services, or production writes.
const obj=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const id={type:'string',pattern:'^[a-z][a-z0-9_-]{0,63}$'},revision={type:'string',pattern:'^[a-f0-9]{16}$'};
export async function registerSiteTools(api){
 const ctx=document.modelContext??navigator.modelContext;
 if(!ctx?.registerTool){api.status('WebMCP unavailable in this browser · local MCP still works');return false;}
 const schema=api.schema();
 const tools=[
 ['living_ui_read_design','Read the saved draft, revision and unsaved-edit status before modifying anything.',obj(),api.read,true],
 ['living_ui_get_selection','Read the card selected in Studio.',obj(),api.selection,true],
 ['living_ui_select_card','Select a card for collaborative discussion.',obj({id},['id']),a=>api.select(a.id),false],
 ['living_ui_get_layout','Measure actual preview card bounding rectangles and host overflow.',obj(),api.geometry,true],
 ['living_ui_set_viewport','Set preview width in CSS pixels, constrained by available window width.',obj({width:{type:'integer',enum:[390,420,768,1100]}},['width']),a=>api.viewport(a.width),false],
 ['living_ui_set_card_layout','Set an existing draft card to half or full width. Requires exact revision; never deploys.',obj({id,columns:{type:'integer',enum:[6,12]},revision},['id','columns','revision']),api.layout,false],
 ['living_ui_replace_card','Replace an existing draft card using its full schema. Preserve bindings unless explicitly requested.',obj({card:schema.cardSchema,revision},['card','revision']),api.replaceCard,false],
 ['living_ui_patch_theme','Merge theme properties into the saved draft. Requires exact revision.',obj({patch:schema.themeSchema,revision},['patch','revision']),api.theme,false],
 ['living_ui_simulate','Display a simulated operating scenario without device control.',obj({scene:{type:'string',enum:['charge','discharge','idle','low','critical','missing']},soc:{type:'number',minimum:0,maximum:100}},['scene']),api.scenario,false],
 ['living_ui_refresh_live','Refresh read-only HA states for current card bindings. Does not issue device commands.',obj(),api.refreshLive,false],
 ['living_ui_history','List stored local draft revisions.',obj(),api.history,true],
 ['living_ui_restore','Restore a previous draft revision, retaining the displaced draft in history.',obj({target:revision,revision},['target','revision']),api.restore,false],
 ['living_ui_export_dashboard','Return draft Lovelace configuration; does not deploy.',obj(),api.dashboard,true]];
 let count=0;for(const [name,description,inputSchema,fn,readOnlyHint] of tools){try{await ctx.registerTool({name,description,inputSchema,annotations:{readOnlyHint},execute:async(input)=>JSON.stringify(await fn(input??{}))});count++;}catch(e){console.warn('WebMCP registration failed',name,e);}}
 api.status('WebMCP '+count+'/'+tools.length+' tools registered · draft only');return count===tools.length;
}
