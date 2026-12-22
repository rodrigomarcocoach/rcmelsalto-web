/* Método RCM dentro de la app: práctica de 3 minutos, domingo RCM, guías y territorio.
   El material de formación vive en la base (solo creador). Acá está cómo se muestra. */
let MT="practica", MD={c:{},r:[]}, ME=null, PR=null;
const lista=a=>'<ul style="margin:0;padding-left:1.1em;display:grid;gap:8px">'+a.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
async function cargarMetodo(){
  const [c,r]=await Promise.all([SB.from("metodo_contenido").select("clave,datos"),SB.from("metodo_registros").select("*").order("id",{ascending:false})]);
  MD.c={};(c.data||[]).forEach(x=>MD.c[x.clave]=x.datos);MD.r=r.data||[];
}
const regs=t=>MD.r.filter(x=>x.tipo===t);
async function guardarReg(tipo,id,datos,ok){
  setStatus("Guardando...");
  const q=id?SB.from("metodo_registros").update({datos,updated_at:new Date().toISOString()}).eq("id",id):SB.from("metodo_registros").insert({tipo,datos});
  const {data,error}=await q.select("id").maybeSingle();
  if(error){setStatus("No se guardó. Probá de nuevo.");return null}
  await cargarMetodo();setStatus(ok||"Guardado.");return data&&data.id;
}

/* ---------- RCM en 3 minutos ---------- */
const PASOS3=[
 {l:"R",t:"Reconocer",q:"¿Qué siento ahora?",s:[["Apoyá los dos pies. Soltá el aire largo.",20],["Recorré tu cuerpo: garganta, pecho, panza.",25],["Quedate donde más lo sentís. Ponele un número del 1 al 10.",15]]},
 {l:"C",t:"Comunicar",q:"¿Qué estoy pensando?",s:[["Escuchá la frase que aparece. Tal cual.",20],["Mirala en la pantalla de un cine. Vos, en la butaca.",20],["Preguntate: ¿es un hecho o es mi opinión?",20]]},
 {l:"M",t:"Moverte",q:"¿Qué decisión consciente tomo?",s:[["Elegí un paso de 1 a 30 segundos.",20],["Hacelo ahora.",30],["Volvé al cuerpo. ¿Qué número hay ahora?",10]]}
];
function tarjetaPractica(){return '<section class="card gold" id="p3"><h2>RCM en 3 minutos</h2><p>Un minuto para sentir, uno para mirar lo que pensás y uno para dar tu paso.</p><div class="bar"><button data-p3="1">Empezar</button><button class="ghost" data-p3="voz">Empezar con voz</button></div></section>'}
function decir(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),vs=speechSynthesis.getVoices(),v=vs.find(x=>/es[-_]AR/i.test(x.lang))||vs.find(x=>/es[-_](419|MX|US|UY)/i.test(x.lang))||vs.find(x=>/^es/i.test(x.lang));u.lang=v?v.lang:"es-AR";if(v)u.voice=v;u.rate=.92;speechSynthesis.speak(u)}catch(e){}}
function correr3(voz){
  if(PR) clearInterval(PR.t);
  const F=[];PASOS3.forEach(p=>p.s.forEach((x,i)=>F.push({p,x,i})));let i=0,fin=0;
  const el=()=>document.getElementById("p3");
  const poner=()=>{const f=F[i];fin=Date.now()+f.x[1]*1000;const e=el();if(!e)return;
    e.innerHTML='<div class="bar" style="justify-content:space-between"><p class="eyebrow">'+f.p.l+' · '+f.p.t+'</p><span class="mute small">'+(i+1)+' de 9</span></div><h2>'+f.p.q+'</h2><p style="font-size:1.35rem;line-height:1.45;min-height:4.4em">'+f.x[0]+'</p><p id="p3n" role="timer" style="font-family:var(--display);font-weight:800;font-size:4.6rem;line-height:1;color:var(--gold2)"></p><div class="prog"><div class="barra"><i style="width:'+Math.round(i/9*100)+'%"></i></div></div><div class="bar"><button class="ghost" data-p3="seguir">Siguiente</button><button class="ghost" data-p3="0">Terminar</button></div>';
    if(voz) decir((f.i===0?f.p.q+" ":"")+f.x[0])};
  const sig=()=>{i++;if(i>=9){parar3();const e=el();if(e)e.innerHTML='<h2>Hecho</h2><p>Hoy sos un 1% más consciente.</p><p class="mute">¿Cambió tu número? Eso es lo que entrenás.</p><button class="ghost" data-p3="1">Otra vez</button>';return}poner()};
  PR={sig,t:setInterval(()=>{const n=document.getElementById("p3n");if(!n){parar3();return}const q=Math.ceil((fin-Date.now())/1000);if(q<=0)sig();else n.textContent=q},150)};poner();
}
function parar3(){if(PR){clearInterval(PR.t);PR=null}try{speechSynthesis.cancel()}catch(e){}}

/* ---------- Domingo RCM ---------- */
function proxDomingo(){const d=new Date();d.setDate(d.getDate()+((7-d.getDay())%7));const u=regs("encuentro").map(x=>x.datos.fecha);const f=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");while(u.includes(f(d)))d.setDate(d.getDate()+7);return f(d)}
function guion(e){
  const B=MD.c.domingo.bloques;return "DOMINGOS DEL 1% · "+fFecha(e.fecha)+"\nTema: "+e.tema+"\nConduce: "+(e.conduce||"Rodrigo")+"\n\n"+B.map(b=>b[0]+" · "+b[2]+" ("+b[1]+" min)\n"+({"R":e.r,"C":e.c,"M":e.m}[b[2][0]]&&b[2][1]===" "?{"R":e.r,"C":e.c,"M":e.m}[b[2][0]]:b[3])+"\nPara quien conduce: "+b[4]).join("\n\n");
}
function vDomingo(){
  const D=MD.c.domingo;if(!D) return '<p class="mute">No llegó el material. Recargá la página.</p>';
  const e=ME&&ME.t==="encuentro"?ME.d:null, G=regs("guia");
  let h='<section class="card"><h2>El domingo RCM</h2><p>Dos horas, siempre en el mismo orden. Cambia el tema, no la estructura.</p>'+D.bloques.map(b=>'<div class="item"><div class="bar" style="justify-content:space-between"><h3>'+esc(b[2])+'</h3><span class="tag gold">'+b[0]+' · '+b[1]+' min</span></div>'+(b[3]?'<p>'+esc(b[3])+'</p>':'')+'<p class="mute small">'+esc(b[4])+'</p></div>').join("")+'</section>';
  if(!e) h+='<section class="card gold"><h2>Armar un domingo</h2><p>Elegí un tema. La app te arma R, C y M para que lo ajustes.</p><div class="bar">'+D.temas.map((t,i)=>'<button class="tab" data-tema3="'+i+'">'+esc(t.t)+'</button>').join("")+'<button class="tab" data-tema3="-1">Otro tema</button></div></section>';
  else h+='<section class="card gold" id="armar" style="scroll-margin-top:84px"><h2>'+(ME.id?"Editar domingo":"Armar un domingo")+'</h2><div class="grid2"><label>Fecha<input id="eF" type="date" value="'+esc(e.fecha)+'"></label><label>Conduce<select id="eC"><option value="">Rodrigo</option>'+G.map(g=>'<option'+(e.conduce===g.datos.nombre?" selected":"")+'>'+esc(g.datos.nombre)+'</option>').join("")+'</select></label></div><label>Tema<input id="eT" value="'+esc(e.tema)+'"></label><label>R · Reconocer<textarea id="eR" rows="4">'+esc(e.r)+'</textarea></label><label>C · Comunicar<textarea id="eK" rows="5">'+esc(e.c)+'</textarea></label><label>M · Moverte, de 1 a 30 segundos<textarea id="eM" rows="4">'+esc(e.m)+'</textarea></label><div class="bar"><button data-mt="guardarE">Guardar</button><button class="ghost" data-mt="copiarE">Copiar guion</button><button class="ghost" data-mt="cerrar">Cerrar</button></div></section>';
  const E=regs("encuentro").slice().sort((a,b)=>(b.datos.fecha||"").localeCompare(a.datos.fecha||""));
  h+='<section class="card"><h2>Tus domingos</h2>'+(E.length?E.map(x=>'<div class="item"><p class="eyebrow">'+esc(fFecha(x.datos.fecha))+'</p><h3>'+esc(x.datos.tema)+'</h3><p class="mute small">Conduce '+esc(x.datos.conduce||"Rodrigo")+'</p><div class="bar"><button class="ghost" data-me="encuentro:'+x.id+'">Abrir</button><button class="danger" data-mdel="'+x.id+'">Borrar</button></div></div>').join(""):'<p class="mute">Todavía no armaste ninguno.</p>')+'</section>';
  return h;
}

/* ---------- Guías del 1% ---------- */
const puntos=h=>(h&&h.p||[]).reduce((a,b)=>a+(b||0),0);
function vGuias(){
  const X=MD.c.guias;if(!X) return '<p class="mute">No llegó el material. Recargá la página.</p>';
  if(ME&&ME.t==="guia") return vGuia(X);
  const G=regs("guia");
  return '<section class="card gold"><h2>Tus guías</h2><p>Son personas de tu comunidad que vos formás para conducir un domingo.</p>'+(G.length?G.map(g=>'<div class="item"><h3>'+esc(g.datos.nombre)+'</h3><p class="mute small">Etapa '+((g.datos.etapa||0)+1)+': '+esc(X.etapas[g.datos.etapa||0][0])+'</p><div class="bar"><button class="ghost" data-me="guia:'+g.id+'">Abrir</button></div></div>').join(""):'<p class="mute">Todavía no sumaste a nadie.</p>')+'<label>Nombre<input id="gN" placeholder="Nombre y apellido"></label><button data-mt="nuevaG">Sumar una guía</button></section>'+
   '<section class="card"><h2>Requisitos para empezar</h2>'+lista(X.entrada)+'</section>'+
   '<section class="card"><h2>El camino</h2>'+X.etapas.map((e,i)=>'<div class="item"><div class="bar" style="justify-content:space-between"><h3>'+(i+1)+'. '+esc(e[0])+'</h3><span class="tag gold">'+esc(e[1])+'</span></div><p>'+esc(e[2])+'</p><p class="mute small">'+(i<4?'Pasa cuando: ':'')+esc(e[3])+'</p></div>').join("")+'</section>'+
   '<section class="card"><h2>Cuando vos observás</h2>'+lista(X.observar)+'</section>'+
   '<section class="card"><h2>Acuerdo de guía</h2>'+lista(X.acuerdo)+'<button class="ghost" data-mt="copiarA">Copiar acuerdo</button></section>'+
   '<section class="card"><h2>Te toca decidir</h2>'+lista(X.pendiente)+'</section>';
}
function vGuia(X){
  const d=ME.d, et=d.etapa||0, req=d.req||[], ok=X.entrada.every((_,i)=>req[i]), H=d.hojas||[], n=ME.h;
  let h='<button class="ghost" data-mt="cerrar">Volver a guías</button><section class="card gold"><h2>'+esc(d.nombre)+'</h2><p class="eyebrow">Etapa '+(et+1)+' de 5 · '+esc(X.etapas[et][0])+'</p><p>'+esc(X.etapas[et][2])+'</p><p class="mute small">'+(et<4?'Pasa cuando: ':'')+esc(X.etapas[et][3])+'</p><div class="bar">'+(et<4?'<button data-mt="sube"'+(et===0&&!ok?" disabled":"")+'>Pasar a la etapa '+(et+2)+'</button>':'')+(et>0?'<button class="ghost" data-mt="baja">Volver una etapa</button>':'')+'</div>'+(et===0&&!ok?'<p class="mute small">Se habilita cuando están todos los requisitos.</p>':'')+'</section>';
  h+='<section class="card"><h2>Requisitos</h2>'+X.entrada.map((r,i)=>'<label class="check"><input type="checkbox" data-req="'+i+'"'+(req[i]?" checked":"")+'> '+esc(r)+'</label>').join("")+'</section>';
  h+='<section class="card"><h2>Hoja de observación</h2>';
  if(n) h+='<p class="mute">1: para trabajar. 2: bien. 3: muy bien.</p><label>Fecha<input id="hF" type="date" value="'+esc(n.f)+'"></label>'+X.criterios.map((c,i)=>'<div class="item"><p>'+esc(c)+'</p><div class="bar">'+[1,2,3].map(v=>'<button class="tab '+(n.p[i]===v?"on":"")+'" data-pt="'+i+":"+v+'">'+v+'</button>').join("")+'</div></div>').join("")+'<p><b>'+puntos(n)+' de 24</b></p><label>Una cosa que funcionó<input id="hA" value="'+esc(n.a)+'"></label><label>Una cosa para ajustar<input id="hB" value="'+esc(n.b)+'"></label><label>Una cosa para probar<input id="hC" value="'+esc(n.c)+'"></label><div class="bar"><button data-mt="guardaH">Guardar hoja</button><button class="ghost" data-mt="cierraH">Cancelar</button></div>';
  else h+='<button data-mt="nuevaH">Nueva hoja</button>'+H.map(x=>{const p=puntos(x),si=p>=20&&!x.p.includes(1);return '<div class="item"><div class="bar"><span class="tag '+(si?"ok":"gold")+'">'+p+' de 24</span><span class="mute small">'+esc(fFecha(x.f))+'</span></div>'+[["Funcionó",x.a],["Para ajustar",x.b],["Para probar",x.c]].filter(y=>y[1]).map(y=>'<p><span class="mute">'+y[0]+':</span> '+esc(y[1])+'</p>').join("")+'</div>'}).join("");
  return h+'</section><button class="danger" data-mdel="'+ME.id+'">Borrar esta guía</button>';
}

/* ---------- Territorio ---------- */
const plata=n=>"$"+Math.round(n).toLocaleString("es-AR");
function vTerritorio(){
  const X=MD.c.territorio;if(!X) return '<p class="mute">No llegó el material. Recargá la página.</p>';
  if(ME&&ME.t==="ciudad"){
    const d=ME.d, ab=d.ab||[], c=(+d.sala||0)+(+d.viaje||0)+(+d.equipo||0)+(+d.pauta||0), nec=Math.ceil(c/10000), cap=+d.cap||0;
    return '<button class="ghost" data-mt="cerrar">Volver a ciudades</button><section class="card gold"><h2>'+esc(d.n)+'</h2>'+(d.nota?'<p>'+esc(d.nota)+'</p>':'')+'<h3>Para abrirla</h3>'+X.abrir.map((r,i)=>'<label class="check"><input type="checkbox" data-ab="'+i+'"'+(ab[i]?" checked":"")+'> '+esc(r)+'</label>').join("")+'</section>'+
     '<section class="card"><h2>¿Se cubre?</h2><div class="grid2">'+[["sala","Sala"],["viaje","Viaje y comida"],["equipo","Actores y equipo"],["pauta","Publicidad"],["cap","Lugares de la sala"]].map(([k,l])=>'<label>'+l+'<input type="number" min="0" inputmode="numeric" data-co="'+k+'" value="'+esc(d[k])+'"></label>').join("")+'</div><p id="cub">'+cubre(c,nec,cap)+'</p><label>Quién recibe allá<input data-co="anf" value="'+esc(d.anf)+'"></label><label>Personas que ya participaron<input type="number" min="0" data-co="imp" value="'+esc(d.imp)+'"></label><button data-mt="guardaC">Guardar</button></section>';
  }
  const Cs=regs("ciudad").slice().sort((a,b)=>(a.datos.o||99)-(b.datos.o||99)), tot=Cs.reduce((a,x)=>a+(+x.datos.imp||0),0);
  return '<section class="card gold"><p><b style="font-family:var(--display);font-size:3.4rem;line-height:1;color:var(--gold2)">'+tot+'</b><br>personas ya participaron</p></section><section class="card"><h2>Conversaciones valientes, por ciudad</h2>'+Cs.map(x=>{const d=x.datos,k=(d.ab||[]).filter(Boolean).length;return '<div class="item"><h3>'+esc(d.n)+'</h3><p class="mute">'+esc(d.nota)+'</p><div class="bar"><span class="tag '+(d.imp?"ok":"gold")+'">'+(d.imp?esc(d.imp)+" personas":k+" de "+X.abrir.length+" listo")+'</span><button class="ghost" data-me="ciudad:'+x.id+'">Abrir</button></div></div>'}).join("")+'<label>Sumar una ciudad<input id="cN"></label><button class="ghost" data-mt="nuevaC">Sumar</button></section><section class="card"><h2>Lo que viaja igual</h2>'+lista(X.formato)+'</section><section class="card"><h2>Lo que pasa después</h2>'+lista(X.orden)+'</section>';
}
const cubre=(c,n,cap)=>!c?'<span class="mute">Cargá los costos y te digo cuántas personas necesitás.</span>':'Costo total: <b>'+plata(c)+'</b>. Con el 2x1 a $20.000 entran $10.000 por persona: se cubre con <b>'+n+' personas</b>.'+(cap?(n<=cap/2?' <span class="tag ok">Entra en la mitad de la sala</span>':n<=cap?' <span class="tag gold">Necesitás más de media sala</span>':' <span class="tag bad">No entra en la sala</span>'):'');

/* ---------- Pantalla y clics ---------- */
function vistaMetodo(){
  const T=[["practica","3 minutos"],["domingo","Domingo RCM"],["guias","Guías"],["territorio","Territorio"]];
  return '<div class="bar">'+T.map(([k,t])=>'<button class="tab '+(MT===k?"on":"")+'" data-mtab="'+k+'">'+t+'</button>').join("")+'</div>'+
   (MT==="practica"?tarjetaPractica()+'<section class="card"><h2>El guion completo</h2><p class="mute">Es la misma en la app, en los domingos, en el 1 a 1 y en las charlas.</p>'+PASOS3.map(p=>'<div class="item"><h3>'+p.l+' · '+p.t+' · 1 minuto</h3><p>'+p.q+'</p>'+lista(p.s.map(x=>x[0]+" ("+x[1]+" s)"))+'</div>').join("")+'</section>':MT==="domingo"?vDomingo():MT==="guias"?vGuias():vTerritorio());
}
const copiar=async t=>{try{await navigator.clipboard.writeText(t);setStatus("Copiado.")}catch(e){setStatus("No se pudo copiar. Mantené apretado el texto para copiarlo.")}};
const leerE=()=>{if(ME&&ME.t==="encuentro"&&$("eT")) Object.assign(ME.d,{fecha:$("eF").value,conduce:$("eC").value,tema:$("eT").value.trim(),r:$("eR").value.trim(),c:$("eK").value.trim(),m:$("eM").value.trim()})};
const leerH=()=>{if(ME&&ME.h&&$("hF")) Object.assign(ME.h,{f:$("hF").value,a:$("hA").value.trim(),b:$("hB").value.trim(),c:$("hC").value.trim()})};
document.addEventListener("input",e=>{const k=e.target.dataset.co;if(!k||!ME) return;ME.d[k]=e.target.value.trim();const d=ME.d,c=(+d.sala||0)+(+d.viaje||0)+(+d.equipo||0)+(+d.pauta||0);$("cub").innerHTML=cubre(c,Math.ceil(c/10000),+d.cap||0)});
document.addEventListener("change",e=>{const d=e.target.dataset;if(!ME) return;
  if(d.req){ME.d.req=ME.d.req||[];ME.d.req[d.req]=e.target.checked;guardarReg("guia",ME.id,ME.d).then(render)}
  if(d.ab){ME.d.ab=ME.d.ab||[];ME.d.ab[d.ab]=e.target.checked;guardarReg("ciudad",ME.id,ME.d)}});
document.addEventListener("click",async e=>{
  const t=e.target.closest("button");if(!t) return;const d=t.dataset, arriba=()=>{render();scrollTo({top:0})}, aca=()=>{const y=scrollY;render();scrollTo(0,y)};
  if(d.p3){if(d.p3==="0"){parar3();const x=$("p3");if(x)x.outerHTML=tarjetaPractica()}else if(d.p3==="seguir"){if(PR)PR.sig()}else correr3(d.p3==="voz");return}
  if(d.mode||d.mtab) parar3();
  if(d.mtab){MT=d.mtab;ME=null;setStatus("");return render()}
  if(d.tema3){const x=MD.c.domingo.temas[+d.tema3]||{};ME={t:"encuentro",id:null,d:{fecha:proxDomingo(),conduce:"",tema:x.t||"",r:x.r||"",c:x.c||"",m:x.m||""}};render();$("armar").scrollIntoView({block:"start"});return}
  if(d.me){const [k,i]=d.me.split(":"),r=MD.r.find(x=>x.id===+i);ME={t:k,id:+i,d:JSON.parse(JSON.stringify(r.datos))};render();if(k==="encuentro")$("armar").scrollIntoView();else scrollTo(0,0);return}
  if(d.mdel){if(!confirm("¿Borrar?")) return;const {error}=await SB.from("metodo_registros").delete().eq("id",+d.mdel);if(error){setStatus("No se borró. Probá de nuevo.");return}ME=null;await cargarMetodo();setStatus("Borrado.");return arriba()}
  if(d.pt){leerH();const [i,v]=d.pt.split(":").map(Number);ME.h.p[i]=v;return aca()}
  switch(d.mt){
    case "cerrar":ME=null;return arriba();
    case "guardarE":{leerE();const x=ME.d;if(!x.tema||!x.fecha){setStatus("Poné tema y fecha.");return}const id=await guardarReg("encuentro",ME.id,x,"Domingo guardado.");if(id){ME=null;render()}return}
    case "copiarE":leerE();return copiar(guion(ME.d));
    case "copiarA":return copiar("ACUERDO DE GUÍA DEL 1%\n\n"+MD.c.guias.acuerdo.map((x,i)=>(i+1)+". "+x).join("\n"));
    case "nuevaG":{const n=$("gN").value.trim();if(!n){setStatus("Escribí el nombre.");return}await guardarReg("guia",null,{nombre:n,etapa:0,req:[],hojas:[]},"Guía sumada.");return render()}
    case "sube":case "baja":ME.d.etapa=(ME.d.etapa||0)+(d.mt==="sube"?1:-1);await guardarReg("guia",ME.id,ME.d);return arriba();
    case "nuevaH":ME.h={f:new Date().toLocaleDateString("sv-SE"),p:Array(8).fill(0),a:"",b:"",c:""};return aca();
    case "cierraH":ME.h=null;return aca();
    case "guardaH":{leerH();if(ME.h.p.some(x=>!x)){setStatus("Falta puntuar algún criterio.");return}ME.d.hojas=[ME.h].concat(ME.d.hojas||[]);if(await guardarReg("guia",ME.id,ME.d,"Hoja guardada."))ME.h=null;else ME.d.hojas.shift();return aca()}
    case "nuevaC":{const n=$("cN").value.trim();if(!n) return;await guardarReg("ciudad",null,{n,nota:"",o:50},"Ciudad sumada.");return render()}
    case "guardaC":if(await guardarReg("ciudad",ME.id,ME.d,"Ciudad guardada.")){ME=null;arriba()}return;
  }
});
