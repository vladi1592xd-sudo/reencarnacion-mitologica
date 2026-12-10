// Isolated design prototype; never imported by game.
const clone=x=>JSON.parse(JSON.stringify(x));
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function valid(g){return Array.isArray(g)&&g.length===15&&g.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=40)&&g.reduce((a,b)=>a+b,0)<=84}
function migrate(s,lifeId){check(s&&typeof s.id==='string'&&typeof s.alive==='boolean','legacy');if(s.schemaVersion===2){check(valid(s.growthQuarterUnits),'growth');return clone(s)}check(s.schemaVersion===undefined||s.schemaVersion===1,'version');return {...clone(s),schemaVersion:2,lifeId,initialCharacterId:s.id,currentCharacterId:s.id,growthQuarterUnits:Array(15).fill(0),conversionHistory:[],returnStack:[],revision:0,operations:[],magicInitiation:false}}
function store(initial){let state=clone(initial);return {read:()=>clone(state),apply(op,fail=false){check(typeof op.id==='string'&&op.id.length>0,'id');if(state.operations.includes(op.id))return clone(state);check(op.revision===state.revision,'revision');check(state.alive,'dead');let n=clone(state);if(op.type==='train'){check(Number.isInteger(op.index)&&op.index>=0&&op.index<15,'index');check(op.index!==10||n.magicInitiation,'magic');n.growthQuarterUnits[op.index]++}else if(op.type==='convert'){check(op.route?.approved===true&&op.route.origin===n.currentCharacterId&&typeof op.route.reversible==='boolean','route');check(op.route.eligible===true,'requirements');if(op.route.reversible)n.returnStack.push({origin:n.currentCharacterId,destination:op.route.destination});else n.returnStack=[];n.currentCharacterId=n.id=op.route.destination;n.conversionHistory.push({origin:op.route.origin,destination:n.id,reversible:op.route.reversible})}else if(op.type==='return'){let f=n.returnStack.at(-1);check(f&&f.destination===n.id&&f.origin===op.destination,'return');n.returnStack.pop();n.currentCharacterId=n.id=f.origin;n.conversionHistory.push({origin:f.destination,destination:f.origin,return:true})}else throw Error('type');check(valid(n.growthQuarterUnits),'growth');n.revision++;n.operations.push(op.id);check(!fail,'injected failure');state=n;return clone(state)}}}
function run(){let results=[];const test=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};const fresh=()=>migrate({id:'A',alive:true,combatHistory:{victories:7},inventory:{x:1}},'life');const eq=(a,b)=>check(JSON.stringify(a)===JSON.stringify(b),'not equal');const rejects=f=>{let rejected=false;try{f()}catch{rejected=true}check(rejected,'expected rejection')};const route=(origin,destination,reversible=true)=>({origin,destination,reversible,approved:true,eligible:true});const op=(id,revision,type,extra={})=>({id,revision,type,...extra});
test('migration preserves legacy',()=>{let s=fresh();eq(s.combatHistory.victories,7);eq(s.inventory,{x:1});eq(s.growthQuarterUnits,Array(15).fill(0))});
test('migration idempotent',()=>{let s=fresh();eq(migrate(s,'other'),s)});
test('invalid legacy',()=>rejects(()=>migrate({},'life')));
test('unknown version',()=>rejects(()=>migrate({id:'A',alive:true,schemaVersion:99},'life')));
test('duplicate training',()=>{let s=store(fresh()),o=op('1',0,'train',{index:0});s.apply(o);s.apply(o);eq(s.read().growthQuarterUnits[0],1)});
test('stale revision',()=>{let s=store(fresh());s.apply(op('1',0,'train',{index:0}));rejects(()=>s.apply(op('2',0,'train',{index:0})))});
test('rollback injected',()=>{let s=store(fresh()),before=s.read();rejects(()=>s.apply(op('1',0,'train',{index:0}),true));eq(s.read(),before)});
test('retry after failure',()=>{let s=store(fresh()),o=op('1',0,'train',{index:0});rejects(()=>s.apply(o,true));s.apply(o);eq(s.read().revision,1)});
test('individual cap',()=>{let a=fresh();a.growthQuarterUnits[0]=40;let s=store(a);rejects(()=>s.apply(op('1',0,'train',{index:0})));eq(s.read(),a)});
test('total cap',()=>{let a=fresh();a.growthQuarterUnits=[40,40,4,...Array(12).fill(0)];let s=store(a);rejects(()=>s.apply(op('1',0,'train',{index:2})))});
test('magic blocked',()=>rejects(()=>store(fresh()).apply(op('1',0,'train',{index:10}))));
test('magic initiated',()=>{let a=fresh();a.magicInitiation=true;eq(store(a).apply(op('1',0,'train',{index:10})).growthQuarterUnits[10],1)});
test('wrong origin',()=>rejects(()=>store(fresh()).apply(op('1',0,'convert',{route:route('X','B')}))));
test('unapproved route',()=>rejects(()=>store(fresh()).apply(op('1',0,'convert',{route:{...route('A','B'),approved:false}}))));
test('unmet requirements',()=>rejects(()=>store(fresh()).apply(op('1',0,'convert',{route:{...route('A','B'),eligible:false}}))));
test('return actual origin',()=>{let s=store(fresh());s.apply(op('1',0,'convert',{route:route('A','B')}));rejects(()=>s.apply(op('2',1,'return',{destination:'X'})));eq(s.apply(op('3',1,'return',{destination:'A'})).id,'A')});
test('irreversible barrier',()=>{let s=store(fresh());s.apply(op('1',0,'convert',{route:route('A','B')}));s.apply(op('2',1,'convert',{route:route('B','C',false)}));rejects(()=>s.apply(op('3',2,'return',{destination:'B'})));eq(s.read().returnStack,[])});
test('100 reversible cycles',()=>{let a=fresh();a.growthQuarterUnits[0]=12;let s=store(a);for(let i=0;i<100;i++){s.apply(op('c'+i,i*2,'convert',{route:route('A','B')}));s.apply(op('r'+i,i*2+1,'return',{destination:'A'}))}eq(s.read().growthQuarterUnits,a.growthQuarterUnits);eq(s.read().combatHistory,a.combatHistory);eq(s.read().id,'A')});
test('dead character blocked',()=>{let a=fresh();a.alive=false;rejects(()=>store(a).apply(op('1',0,'train',{index:0})))});
test('serialized recovery',()=>{let s=store(fresh());s.apply(op('1',0,'train',{index:0}));eq(store(JSON.parse(JSON.stringify(s.read()))).read(),s.read())});
return results}

const results=run(); console.log(JSON.stringify(results,null,2)); if(results.some(x=>!x.pass))throw Error('Tests failed');
