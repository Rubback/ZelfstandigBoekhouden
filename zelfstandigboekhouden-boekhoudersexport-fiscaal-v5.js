/* Boekhoudersexport v5: dezelfde knop, met creditnota-tab en netto-samenvatting.
   Alleen lezen. Laad in plaats van de oude boekhoudersexport-v1.js. */
(()=>{'use strict';
const BASE='https://vrjoqlwlvmtpytjprgxg.supabase.co',KEY='sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
const $=id=>document.getElementById(id),num=x=>Number(x)||0;
function session(){for(const st of [sessionStorage,localStorage])for(const key of ['zelfstandigboekhouden-cloud-session-v1','sb-vrjoqlwlvmtpytjprgxg-auth-token'])try{const j=JSON.parse(st.getItem(key)||'null'),s=j?.currentSession||j?.session||j;if(s?.access_token&&s?.user?.id)return s}catch{}return null}
async function all(table){const s=session();if(!s)throw Error('Log eerst in bij Mijn account.');const out=[];for(let offset=0;offset<=100000;offset+=1000){const r=await fetch(`${BASE}/rest/v1/${table}?select=*&limit=1000&offset=${offset}`,{headers:{apikey:KEY,Authorization:'Bearer '+s.access_token}});const j=await r.json();if(!r.ok)throw Error(j.message||'Cloudfout');if(!Array.isArray(j))throw Error('Ongeldige cloudrespons');out.push(...j);if(j.length<1000)return out}throw Error('Te veel records')}
const enc=new TextEncoder(),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function col(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
function worksheet(h,rows){const data=[h,...rows];return '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetData>'+data.map((row,i)=>`<row r="${i+1}">`+row.map((v,j)=>v===null||v===undefined||v===''?'':v&&typeof v==='object'&&typeof v.formula==='string'?`<c r="${col(j)}${i+1}"><f>${esc(v.formula.replace(/^=/,''))}</f></c>`:typeof v==='number'&&Number.isFinite(v)?`<c r="${col(j)}${i+1}"><v>${v}</v></c>`:`<c r="${col(j)}${i+1}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`).join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:'+col(h.length-1)+data.length+'"/></worksheet>'}
const u16=n=>[n&255,n>>>8&255],u32=n=>[n&255,n>>>8&255,n>>>16&255,n>>>24&255];const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});function crc(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function zip(files){const local=[],central=[];let off=0;for(const [name,text] of files){const n=enc.encode(name),d=enc.encode(text),sum=crc(d),l=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(sum),...u32(d.length),...u32(d.length),...u16(n.length),...u16(0),...n]);local.push(l,d);central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(sum),...u32(d.length),...u32(d.length),...u16(n.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off),...n]));off+=l.length+d.length}const size=central.reduce((a,b)=>a+b.length,0);return new Blob([...local,...central,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(size),...u32(off),...u16(0)])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function workbook(sheets){const types=['<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'],rels=['<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'],files=[];sheets.forEach((s,i)=>{const id=i+1;types.push(`<Override PartName="/xl/worksheets/sheet${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);rels.push(`<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${id}.xml"/>`);files.push([`xl/worksheets/sheet${id}.xml`,worksheet(s.headers,s.rows)])});types.push('</Types>');rels.push('</Relationships>');files.push(['[Content_Types].xml',types.join('')],['_rels/.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],['xl/workbook.xml','<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${esc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'],['xl/_rels/workbook.xml.rels',rels.join('')]);return zip(files)}
function depreciation(x,y){const start=Number(String(x.purchase_date||'').slice(0,4)),years=num(x.depreciation_years)||1;return start&&y>=start&&y<start+years?num(x.purchase_amount)*num(x.professional_percentage??100)/100/years:0}
async function run(){const btn=$('bookkeeperExportBtn'),status=$('bookkeeperExportStatus');btn.disabled=true;status.textContent='☁️ Boekingen en creditnota’s ophalen…';try{const y=Number($('dashboardYear')?.value||$('year')?.value||new Date().getFullYear());if(!Number.isInteger(y)||y<2020||y>2100)throw Error('Ongeldig boekjaar');const [transactions,investments,notes]=await Promise.all([all('transactions'),all('investments'),all('credit_notes')]);const entries=transactions.filter(t=>String(t.transaction_date||'').startsWith(y+'-')),income=entries.filter(t=>t.type==='income'),expenses=entries.filter(t=>t.type==='expense'),active=income.filter(t=>t.payment_status!=='cancelled'),yearNotes=notes.filter(n=>String(n.credit_note_date||'').startsWith(y+'-'));const byId=new Map(transactions.map(t=>[t.id,t]));let sales=0,purchase=0;const cnRows=[];for(const n of yearNotes){const t=byId.get(n.original_transaction_id);if(!t||t.type!==(n.direction==='sales'?'income':'expense'))throw Error('Creditnota '+n.credit_note_number+' heeft geen geldige oorspronkelijke factuur');const amt=num(n.amount),pct=num(t.professional_percentage??100),effect=n.direction==='sales'?amt:amt*pct/100;if(n.direction==='sales')sales+=amt;else purchase+=effect;cnRows.push([n.credit_note_date,n.direction==='sales'?'Verkoop':'Aankoop',n.credit_note_number,t.invoice_number||'',t.transaction_date||'',t.party||'',n.description||'',amt,pct,effect,n.original_transaction_id,n.id])}
const revenue=active.reduce((s,t)=>s+num(t.amount),0),costs=expenses.reduce((s,t)=>s+num(t.amount)*num(t.professional_percentage??100)/100,0),depr=investments.reduce((s,t)=>s+depreciation(t,y),0),categories=new Map();for(const e of expenses){const c=e.category||'Andere';categories.set(c,(categories.get(c)||0)+num(e.amount)*num(e.professional_percentage??100)/100)}const open=active.filter(t=>t.payment_status!=='paid'),missing=[...expenses,...investments.filter(x=>Number(String(x.purchase_date||'').slice(0,4))<=y)].filter(x=>!x.proof_path),inv=investments.filter(x=>Number(String(x.purchase_date||'').slice(0,4))<=y);
const sheets=[{name:'Samenvatting',headers:['Onderdeel','Waarde'],rows:[['Boekjaar',y],['Omzet bruto',revenue],['Verkoopcreditnota’s',-sales],['Omzet netto',revenue-sales],['Beroepskosten bruto',costs],['Aankoopcreditnota’s',-purchase],['Beroepskosten netto',costs-purchase],['Afschrijvingen',depr],['Totale kosten netto',costs-purchase+depr],['Voorlopig resultaat netto',revenue-sales-costs+purchase-depr],['Aantal verkoopcreditnota’s',yearNotes.filter(n=>n.direction==='sales').length],['Aantal aankoopcreditnota’s',yearNotes.filter(n=>n.direction==='purchase').length],['Opmerking','Creditnota’s toegerekend volgens creditnotadatum. Openstaande facturen zijn nog niet netto gecorrigeerd.']]},{name:'Inkomsten',headers:['Datum','Klant','Omschrijving','Factuurnummer','Bedrag EUR','Status','Vervaldatum','Betaaldatum','Record-ID'],rows:income.map(x=>[x.transaction_date,x.party||'',x.description||'',x.invoice_number||'',num(x.amount),x.payment_status||'open',x.due_date||'',x.paid_date||'',x.id])},{name:'Kosten',headers:['Datum','Leverancier','Omschrijving','Categorie','Bedrag EUR','Beroepspercentage','Beroepskost EUR','Bewijsstuk','Record-ID'],rows:expenses.map(x=>[x.transaction_date,x.party||'',x.description||'',x.category||'',num(x.amount),num(x.professional_percentage??100),num(x.amount)*num(x.professional_percentage??100)/100,x.proof_path?'Ja':'Nee',x.id])},{name:'Investeringen',headers:['Aankoopdatum','Leverancier','Omschrijving','Categorie','Aankoopbedrag EUR','Beroepspercentage','Afschrijvingsjaren','Afschrijving boekjaar EUR','Bewijsstuk','Record-ID'],rows:inv.map(x=>[x.purchase_date,x.supplier||'',x.description||'',x.category||'',num(x.purchase_amount),num(x.professional_percentage??100),num(x.depreciation_years)||1,depreciation(x,y),x.proof_path?'Ja':'Nee',x.id])},{name:'Creditnota’s',headers:['Creditnotadatum','Soort','Creditnotanummer','Oorspronkelijke factuur','Factuurdatum','Klant of leverancier','Omschrijving','Creditnotabedrag EUR','Beroepspercentage','Effect EUR','Factuur-ID','Creditnota-ID'],rows:cnRows},{name:'Openstaande facturen',headers:['Datum','Klant','Factuurnummer','Bedrag EUR (bruto)','Vervaldatum','Status','Record-ID'],rows:open.map(x=>[x.transaction_date,x.party||'',x.invoice_number||'',num(x.amount),x.due_date||'',x.payment_status||'open',x.id])},{name:'Bewijsstukkencontrole',headers:['Soort','Datum','Leverancier','Omschrijving','Record-ID'],rows:missing.map(x=>[x.type==='expense'?'Kost':'Investering',x.transaction_date||x.purchase_date,x.party||x.supplier||'',x.description||'',x.id])},{name:'Kosten per categorie',headers:['Categorie','Beroepskosten bruto EUR'],rows:[...categories].sort((a,b)=>b[1]-a[1])}
];
// Aangiftevoorbereiding: uitsluitend boekhoudkundige bedragen, geen definitieve fiscale aangifte.
const netRevenue=revenue-sales,netCosts=costs-purchase,preliminary=netRevenue-netCosts-depr;
const fiscalRows=[
 ['Boekjaar',y,'Berekend','Geselecteerd boekjaar'],
 ['Bruto-omzet',revenue,'Berekend','Inkomsten uit Supabase; geannuleerde facturen uitgesloten'],
 ['Verkoopcreditnota’s',-sales,'Berekend','Op datum creditnota'],
 ['Netto-omzet',netRevenue,'Berekend','Bruto-omzet minus verkoopcreditnota’s'],
 ['Beroepskosten vóór creditnota’s',costs,'Berekend','Volgens geregistreerde beroepspercentages'],
 ['Aankoopcreditnota’s',-purchase,'Berekend','Volgens percentage van oorspronkelijke kost'],
 ['Beroepskosten netto',netCosts,'Berekend','Vóór fiscale beoordeling van aftrekbaarheid'],
 ['Afschrijvingen',depr,'Te controleren','Vereenvoudigde lineaire afschrijving, controleer startdatum en fiscale regels'],
 ['Voorlopig beroepsresultaat',preliminary,'Te controleren','Administratief resultaat, niet noodzakelijk belastbare winst'],
 ['Betaalde sociale bijdragen',null,'Ontbreekt','Werkelijk betaalde en aftrekbare bijdragen afzonderlijk bevestigen'],
 ['Andere beroepsinkomsten',null,'Ontbreekt','Bijvoorbeeld loon of studentenjob, indien van toepassing'],
 ['Andere aftrekposten en correcties',null,'Ontbreekt','Privégegevens en fiscale correcties niet in de app'],
 ['Definitieve belastbare basis',null,'Niet berekend','Niet afleiden zonder volledige fiscale gegevens'],
 ['Te betalen personenbelasting',null,'Niet berekend','Afhankelijk van totale persoonlijke fiscale situatie'],
 ['Aangiftecodes',null,'Te controleren','Vast te stellen volgens statuut, aanslagjaar en officiële aangifte'],
 ['Controle ontbrekende bewijsstukken',missing.length,'Te controleren','Aantal kosten/investeringen zonder gekoppeld bewijs'],
 ['Controle creditnota’s',yearNotes.length,'Berekend','Aantal creditnota’s in geselecteerd boekjaar'],
 ['Bron','Supabase cloudgegevens','Berekend','Uitsluitend ingelogd account via bestaande RLS'],
 ['Gebruik','Voorbereiding voor boekhouder','Te controleren','Geen indiening en geen fiscaal advies']
];
sheets.push({name:'Personenbelasting',headers:['Onderdeel','Bedrag of waarde','Status','Toelichting'],rows:fiscalRows});
// Aanvullende voorbereiding: geen onbevestigde fiscale tarieven of btw-rubrieken invullen.
const socialRows=[
 ['Boekjaar',y,'Berekend','Geselecteerd inkomstenjaar'],
 ['Netto-omzet',netRevenue,'Berekend','Administratieve omzet na verkoopcreditnota’s'],
 ['Beroepskosten netto',netCosts,'Berekend','Na aankoopcreditnota’s; fiscale aftrekbaarheid te beoordelen'],
 ['Afschrijvingen',depr,'Te controleren','Lineair model uit de app'],
 ['Voorlopig beroepsresultaat',preliminary,'Te controleren','Niet gelijkstellen aan officiële bijdragegrondslag'],
 ['Statuut zelfstandige',null,'Ontbreekt','Student-zelfstandige, bijberoep of hoofdberoep verifiëren'],
 ['Werkelijk betaalde sociale bijdragen',null,'Ontbreekt','Betaalattesten sociaal verzekeringsfonds nodig'],
 ['Voorlopig verschuldigde bijdragen',null,'Niet berekend','Officiële jaargrenzen, statuut en bijdragebasis nodig'],
 ['Regularisaties vorige jaren',null,'Ontbreekt','Afrekeningen sociaal verzekeringsfonds controleren'],
 ['Bijdragegrondslag',null,'Niet berekend','Fiscaal beroepsinkomen kan afwijken van app-resultaat'],
 ['Controle','Geen definitieve berekening','Te controleren','Voorbereiding voor sociaal verzekeringsfonds/boekhouder']
];
sheets.push({name:'Sociale bijdragen',headers:['Onderdeel','Bedrag of waarde','Status','Toelichting'],rows:socialRows});
const vatRows=[
 ['Boekjaar',y,'Berekend','Kalenderjaar uit export'],
 ['Omzet na creditnota’s',netRevenue,'Te controleren','Geen automatische btw-grondslag; omzetdefinitie kan verschillen'],
 ['Aantal inkomsten',income.length,'Berekend','Inkomsten geboekt in dit jaar'],
 ['Aantal verkoopcreditnota’s',yearNotes.filter(n=>n.direction==='sales').length,'Berekend','Creditnota’s met datum in dit jaar'],
 ['Aantal aankoopcreditnota’s',yearNotes.filter(n=>n.direction==='purchase').length,'Berekend','Creditnota’s met datum in dit jaar'],
 ['Btw-regime',null,'Ontbreekt','Vrijstelling kleine ondernemingen of normale regeling bevestigen'],
 ['Btw op verkopen',null,'Ontbreekt','Btw-tarief en maatstaf per factuur nodig'],
 ['Aftrekbare btw op aankopen',null,'Ontbreekt','Factuur-btw, recht op aftrek en gemengd gebruik nodig'],
 ['Btw-effect creditnota’s',null,'Ontbreekt','Btw-specificatie op creditnota’s nodig'],
 ['EU- en buitenlandse handelingen',null,'Ontbreekt','Intracommunautaire en verleggingsregels afzonderlijk beoordelen'],
 ['Voorstel btw-aangifterubrieken',null,'Niet berekend','Niet veilig te bepalen uit alleen brutobedragen'],
 ['Jaarlijkse klantenlisting',null,'Te controleren','Identiteit en omzet per Belgische btw-plichtige klant vereist'],
 ['Controle','Geen officiële btw-aangifte','Te controleren','Btw-regime en bewijsstukken eerst aanvullen']
];
sheets.push({name:'Btw voorbereiding',headers:['Onderdeel','Bedrag of waarde','Status','Toelichting'],rows:vatRows});
const checkRows=[
 ['Bewijsstukken zonder koppeling',missing.length,'Te controleren','Controleer tabblad Bewijsstukkencontrole'],
 ['Creditnota’s',yearNotes.length,'Berekend','Controleer tabblad Creditnota’s'],
 ['Persoonlijke andere inkomsten',null,'Ontbreekt','Nodig voor personenbelasting'],
 ['Betaalattesten sociale bijdragen',null,'Ontbreekt','Niet afzonderlijk bevestigd in export'],
 ['Btw-regime en factuur-btw',null,'Ontbreekt','Nodig voor btw-aangiftevoorstel'],
 ['Fiscaal statuut',null,'Te controleren','Student-zelfstandige, bijberoep of hoofdberoep'],
 ['Afschrijvingsregels',depr,'Te controleren','Controleer aankoopdata en fiscale afschrijving'],
 ['Aangiftecodes en officiële grenzen',null,'Te controleren','Gebruik geldende officiële gegevens voor inkomstenjaar'],
 ['Conclusie','Voorbereiding, geen indiening','Te controleren','Laat bedragen door boekhouder valideren']
];
sheets.push({name:'Fiscale controle',headers:['Controlepunt','Waarde','Status','Actie'],rows:checkRows});
  // Boekhoudersexport v5: detailtotalen en controleformules, voor elk boekjaar dynamisch.
  const F=formula=>({formula});
  const q=name=>"'"+name.replace(/'/g,"''")+"'";
  const last=name=>sheets.find(s=>s.name===name).rows.length+1;
  const sum=(name,col)=>last(name)===1?F('0'):F(`SUM(${q(name)}!${col}2:${col}${last(name)-1})`);
  const addTotal=(name,cols)=>{
    const sh=sheets.find(s=>s.name===name),end=sh.rows.length+1;
    const row=Array(sh.headers.length).fill('');row[0]='TOTAAL DETAIL';
    for(const col of cols){const idx=col.charCodeAt(0)-65;row[idx]=end===1?F('0'):F(`SUM(${col}2:${col}${end})`)}
    sh.rows.push(row);
  };
  addTotal('Inkomsten',['E']);
  addTotal('Kosten',['E','G']);
  addTotal('Investeringen',['E','H']);
  addTotal('Creditnota’s',['H','J']);
  addTotal('Kosten per categorie',['B']);
  // Openstaande facturen: netto na alle creditnota's, zonder te doen alsof betalingen gekend zijn.
  const cnByInvoice=new Map();
  for(const n of notes){if(n.direction!=='sales')continue;cnByInvoice.set(n.original_transaction_id,(cnByInvoice.get(n.original_transaction_id)||0)+num(n.amount))}
  const openSheet=sheets.find(s=>s.name==='Openstaande facturen');
  openSheet.headers.splice(4,0,'Creditnota’s EUR','Netto na CN EUR');
  openSheet.headers[3]='Oorspronkelijk bedrag EUR';
  openSheet.rows=open.map(x=>{
    const credited=cnByInvoice.get(x.id)||0;
    const balance=num(x.amount)-credited;
    return [x.transaction_date,x.party||'',x.invoice_number||'',num(x.amount),credited,Math.max(0,balance),x.due_date||'',x.payment_status||'open',x.id]
  });
  openSheet.rows.push(['TOTAAL DETAIL','','',F(`SUM(D2:D${openSheet.rows.length+1})`),F(`SUM(E2:E${openSheet.rows.length+1})`),F(`SUM(F2:F${openSheet.rows.length+1})`),'','', '']);
  // Het veld betalingsstatus bevat geen betrouwbaar betaald bedrag: netto na CN is GEEN openstaand saldo.
  const checks=[
    ['Omzet bruto',sum('Inkomsten','E'),F('IF(ABS(B2-'+q('Samenvatting')+'!B3)<0.01,"OK","VERSCHIL")')],
    ['Verkoopcreditnota’s',F(`-SUMIF(${q('Creditnota’s')}!B2:B${last('Creditnota’s')-1},"Verkoop",${q('Creditnota’s')}!J2:J${last('Creditnota’s')-1})`),F('IF(ABS(B3-'+q('Samenvatting')+'!B4)<0.01,"OK","VERSCHIL")')],
    ['Netto-omzet',F('B2+B3'),F('IF(ABS(B4-'+q('Samenvatting')+'!B5)<0.01,"OK","VERSCHIL")')],
    ['Beroepskosten bruto',sum('Kosten','G'),F('IF(ABS(B5-'+q('Samenvatting')+'!B6)<0.01,"OK","VERSCHIL")')],
    ['Aankoopcreditnota’s',F(`-SUMIF(${q('Creditnota’s')}!B2:B${last('Creditnota’s')-1},"Aankoop",${q('Creditnota’s')}!J2:J${last('Creditnota’s')-1})`),F('IF(ABS(B6-'+q('Samenvatting')+'!B7)<0.01,"OK","VERSCHIL")')],
    ['Beroepskosten netto',F('B5+B6'),F('IF(ABS(B7-'+q('Samenvatting')+'!B8)<0.01,"OK","VERSCHIL")')],
    ['Afschrijvingen',sum('Investeringen','H'),F('IF(ABS(B8-'+q('Samenvatting')+'!B9)<0.01,"OK","VERSCHIL")')],
    ['Totale kosten',F('B7+B8'),F('IF(ABS(B9-'+q('Samenvatting')+'!B10)<0.01,"OK","VERSCHIL")')],
    ['Voorlopig resultaat',F('B4-B9'),F('IF(ABS(B10-'+q('Samenvatting')+'!B11)<0.01,"OK","VERSCHIL")')],
    ['Beroepskosten per categorie',sum('Kosten per categorie','B'),F('IF(ABS(B11-B5)<0.01,"OK","VERSCHIL")')]
  ];
  const cover={name:'Controle v5',headers:['CONTROLE BOEKJAAR '+y,'Bedrag EUR','Aansluiting'],rows:[...checks,
    ['Status export','Administratief overzicht, geen definitieve fiscale aangifte',''],
    ['Openstaande facturen','Netto na creditnota’s, vóór betalingen','Betalingsbedragen niet beschikbaar'],
    ['Afschrijvingen','Vereenvoudigd lineair model','Proratering en fiscale aftrekbaarheid controleren'],
    ['Btw','Inclusief/exclusief btw niet bevestigd','Btw-grondslag niet berekend'],
    ['Bewijsstukken',missing.length,'Ontbrekende bewijsstukken controleren'],
    ['Sociale bijdragen','Werkelijk betaalde bedragen niet bevestigd','Niet dubbel aftrekken'],
    ['Bron','Supabase van ingelogde gebruiker','Exportdatum '+new Date().toISOString().slice(0,10)]
  ]};
  sheets.unshift(cover);
  const summary=sheets.find(s=>s.name==='Samenvatting');
  summary.rows[summary.rows.length-1][1]='Creditnota’s op creditnotadatum; openstaande facturen netto na CN maar exclusief betalingen. Afschrijvingen indicatief.';
const blob=workbook(sheets),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`ZelfstandigBoekhouden-boekhouder-${y}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent=`✅ Excel-download gestart: ${cnRows.length} creditnota’s inbegrepen. Controleer Controle v5 en de nettofacturen; fiscale bedragen blijven indicatief.`}catch(e){status.textContent='❌ Export mislukt: '+e.message+'. Geen gegevens gewijzigd.'}finally{btn.disabled=false}}
function init(){const dash=$('dashboard');if(!dash)return;let card=$('bookkeeperExportCard');if(!card){card=document.createElement('div');card.className='card';card.id='bookkeeperExportCard';card.innerHTML='<h2>📥 Boekhoudersexport</h2><p class="small">Inclusief creditnota’s, netto-omzet en fiscale aangiftevoorbereiding in één Excel-bestand.</p><button id="bookkeeperExportBtn" type="button" class="primary">Exporteer boekjaar naar Excel</button><p id="bookkeeperExportStatus" class="small" aria-live="polite"></p>';dash.appendChild(card)}const old=$('bookkeeperExportBtn');if(!old)return;const replacement=old.cloneNode(true);old.replaceWith(replacement);replacement.addEventListener('click',run);const desc=card.querySelector('.note');if(desc)desc.textContent='Exporteer het geselecteerde boekjaar inclusief inkomsten, kosten, investeringen, creditnota’s, nettoresultaat, voorbereiding personenbelasting, sociale bijdragen, btw en fiscale controles.'}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
