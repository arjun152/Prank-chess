// Royal Gambit server — zero dependencies. Run: ADMIN_USER=you ADMIN_PASS=secret node server.js
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,AU=process.env.ADMIN_USER||'admin',AP=process.env.ADMIN_PASS||'changeme';
const h=s=>crypto.createHash('sha256').update(String(s)).digest(),eq=(a,b)=>crypto.timingSafeEqual(h(a),h(b));
const C=new Map(),Q=[],T=new Set();let pm=false;
const send=(c,ev,d)=>{try{c.res.write(`event: ${ev}\ndata: ${JSON.stringify(d||{})}\n\n`)}catch(e){}};
const all=(ev,d)=>C.forEach(c=>send(c,ev,d));
const unq=c=>{const i=Q.indexOf(c.id);if(i>=0)Q.splice(i,1)};
function stop(c,reason){if(!c.opp)return;const o=C.get(c.opp);c.opp=null;if(o&&o.opp===c.id){o.opp=null;send(o,'end',{reason})}}
const json=(res,code,x)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(x||{}))};
function handle(p,d,res){
 if(p=='/login')return setTimeout(()=>{if(eq(d.u,AU)&&eq(d.p,AP)){const t=crypto.randomBytes(24).toString('hex');T.add(t);json(res,200,{t})}else json(res,401)},400);
 if(p=='/prank'){if(!T.has(d.t))return json(res,401);if(d.k=='mode')pm=!!d.on;const{t,...x}=d;all('prank',x);return json(res,200)}
 const c=C.get(d.id);if(!c)return json(res,200);
 if(p=='/queue'){unq(c);stop(c);const oid=Q.find(i=>i!==c.id&&C.has(i));
  if(oid){Q.splice(Q.indexOf(oid),1);const o=C.get(oid),w=Math.random()<.5;c.opp=oid;o.opp=c.id;send(c,'match',{color:w?'w':'b'});send(o,'match',{color:w?'b':'w'})}else Q.push(c.id)}
 else if(p=='/move'&&c.opp&&Array.isArray(d.m)){const o=C.get(c.opp),a=T.has(d.t);if(o)send(o,'move',{m:d.m.slice(0,a?4:2).map((v,i)=>i==2?(v=='c'?'c':0):Number(v)),x:a?1:0})}
 else if(p=='/threat'&&T.has(d.t)&&c.opp){const o=C.get(c.opp);if(o)send(o,'threat',{text:String(d.text||'').slice(0,200)})}
 else if(p=='/resign')stop(c,'Opponent resigned');
 else if(p=='/leave'){unq(c);stop(c,'Opponent left the match')}
 json(res,200)}
http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');if(req.method=='OPTIONS'){res.writeHead(204);return res.end()}
 if(u.pathname=='/events'){const id=String(u.searchParams.get('id')||'').slice(0,64);if(!id){res.writeHead(400);return res.end()}
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});
  const old=C.get(id),c={id,res,opp:old?old.opp:null};C.set(id,c);res.write(': ok\n\n');send(c,'hello',{pm});all('count',{n:C.size});
  const hb=setInterval(()=>{try{res.write(': hb\n\n')}catch(e){}},20000);
  req.on('close',()=>{clearInterval(hb);if(C.get(id)!==c)return;unq(c);stop(c,'Opponent left the match');C.delete(id);all('count',{n:C.size})});return}
 if(req.method=='POST'){let b='';req.on('data',x=>{b+=x;if(b.length>1e4)req.destroy()});req.on('end',()=>{let d={};try{d=JSON.parse(b)}catch(e){}handle(u.pathname,d,res)});return}
 if(u.pathname=='/config.js')return fs.readFile(path.join(__dirname,'config.js'),(e,x)=>{res.writeHead(200,{'Content-Type':'text/javascript'});res.end(e?'':x)});
 fs.readFile(path.join(__dirname,'index.html'),(e,x)=>{if(e){res.writeHead(500);return res.end('index.html missing')}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});res.end(x)})
}).listen(PORT,()=>console.log('Royal Gambit running on port '+PORT+(AP=='changeme'?'  — set ADMIN_USER and ADMIN_PASS!':'')));
