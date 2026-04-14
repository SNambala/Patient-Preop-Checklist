import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const MED_CONDS = [
  { key: 'hypertension', label: 'Hypertension' }, { key: 'diabetes', label: 'Diabetes' },
  { key: 'smoking', label: 'Smoking' }, { key: 'stroke', label: 'Stroke' },
  { key: 'pci', label: 'PCI' }, { key: 'rib_fracture', label: 'Rib Fracture' },
  { key: 'renal_failure', label: 'Renal Failure' },
];
const MED_OPTS = [
  { key: 'beta_blocker', label: 'Beta Blocker' }, { key: 'ace_inhibitor', label: 'ACE Inhibitor' },
  { key: 'anticoagulation', label: 'Anticoagulation' }, { key: 'clopidogrel_ticagrelor', label: 'Clopidogrel / Ticagrelor' },
];
const BW_FIELDS = [
  { key: 'blood_urea', label: 'Blood Urea', u: 'mg/dL' }, { key: 'serum_creatinine', label: 'Serum Creatinine', u: 'mg/dL' },
  { key: 'hb', label: 'Hb', u: 'g/dL' }, { key: 'hba1c', label: 'HbA1C', u: '%' },
  { key: 'homocysteine', label: 'Homocysteine', u: 'µmol/L' }, { key: 'ldl', label: 'LDL', u: 'mg/dL' },
];
const INV_ITEMS = [
  { key: 'echocardiogram', label: 'Echocardiogram' }, { key: 'cxr', label: 'CXR' },
  { key: 'ct_scan', label: 'CT Scan' }, { key: 'pft', label: 'PFT' },
];
const EF_VALS = [25, 30, 35, 40, 45, 50];

function calcGFR(age: number, wt: number, cr: number, f: boolean) { if(!age||!wt||!cr||cr<=0)return 0; let g=((140-age)*wt)/(72*cr); if(f)g*=0.85; return Math.round(g*10)/10; }
function calcBSA(cm: number, kg: number) { if(!cm||!kg)return 0; return Math.round(0.007184*Math.pow(cm,0.725)*Math.pow(kg,0.425)*100)/100; }
function ftCm(ft: number, inch: number) { return (ft*12+inch)*2.54; }
function genDates() { const d=[]; const t=new Date(); for(let i=0;i<30;i++){const x=new Date(t);x.setDate(t.getDate()-i);d.push(x.toISOString().split('T')[0]);} return d; }
function genFutureDates() { const d=[]; const t=new Date(); for(let i=0;i<=90;i++){const x=new Date(t);x.setDate(t.getDate()+i);d.push(x.toISOString().split('T')[0]);} return d; }

export default function PatientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [pt, setPt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  // Edit states
  const [eStatus, setEStatus] = useState(''); const [eNotes, setENotes] = useState('');
  const [eBP, setEBP] = useState(''); const [eHR, setEHR] = useState(''); const [eTemp, setETemp] = useState(''); const [eSao2, setESao2] = useState('');
  const [eMh, setEMh] = useState<any>({}); const [eBw, setEBw] = useState<any>({});
  const [eMedCk, setEMedCk] = useState<any>({}); const [eClopD, setEClopD] = useState('');
  const [eHtFt, setEHtFt] = useState(''); const [eHtIn, setEHtIn] = useState(''); const [eWt, setEWt] = useState('');
  const [eInv, setEInv] = useState<any>({}); const [eProc, setEProc] = useState(''); const [eValve, setEValve] = useState(''); const [eRobot, setERobot] = useState(false);
  const [showDatePk, setShowDatePk] = useState(false); const [showEfPk, setShowEfPk] = useState(false);
  const [showSurgDatePk, setShowSurgDatePk] = useState(false); const [eSurgDate, setESurgDate] = useState('');

  useEffect(() => { fetchPt(); }, [id]);

  const fetchPt = async () => {
    try {
      const r = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`);
      if (!r.ok) throw new Error();
      const d = await r.json(); setPt(d);
      setEStatus(d.status); setENotes(d.notes||'');
      setEBP(d.blood_pressure||''); setEHR(d.heart_rate||''); setETemp(d.temperature||''); setESao2(d.room_sao2||'');
      setEMh(d.medical_history||{}); setEBw(d.blood_work||{});
      setEMedCk(d.medication_checklist||{}); setEClopD(d.medication_checklist?.clopidogrel_last_dose||'');
      setEHtFt(d.height_feet?String(d.height_feet):''); setEHtIn(d.height_inches?String(d.height_inches):''); setEWt(d.weight_kg?String(d.weight_kg):'');
      setEInv(d.investigations||{}); setEProc(d.procedure_planned?.procedure_description||d.procedure_type||'');
      setEValve(d.procedure_planned?.valve_choice||''); setERobot(d.procedure_planned?.robotics||false);
      setESurgDate(d.surgery_date||'');
    } catch { Alert.alert('Error','Failed to load'); router.back(); } finally { setLoading(false); }
  };

  const cBSA = () => calcBSA(ftCm(parseInt(eHtFt)||pt?.height_feet||0, parseInt(eHtIn)||pt?.height_inches||0), parseFloat(eWt)||pt?.weight_kg||0);
  const cGFR = () => pt ? calcGFR(pt.age, parseFloat(eWt)||pt.weight_kg||0, parseFloat(eBw.serum_creatinine||pt.blood_work?.serum_creatinine)||0, pt.gender==='Female') : 0;

  const handleSave = async () => {
    setSaving(true);
    try {
      const r = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          status:eStatus, notes:eNotes, blood_pressure:eBP, heart_rate:eHR, temperature:eTemp, room_sao2:eSao2,
          medical_history:eMh, blood_work:eBw,
          height_feet:parseInt(eHtFt)||null, height_inches:parseInt(eHtIn)||null, weight_kg:parseFloat(eWt)||null,
          bsa:cBSA()||null, gfr:cGFR()||null,
          medication_checklist:{...eMedCk, clopidogrel_last_dose:eClopD||null},
          investigations:eInv,
          procedure_planned:{procedure_description:eProc, valve_choice:eValve, robotics:eRobot},
          procedure_type:eProc,
          surgery_date:eSurgDate||null,
        }),
      });
      if (!r.ok) throw new Error();
      const u = await r.json(); setPt(u); setEditing(false); Alert.alert('Success','Updated');
    } catch { Alert.alert('Error','Failed to update'); } finally { setSaving(false); }
  };

  const handleDelete = () => {
    Alert.alert('Delete','Are you sure?',[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:async()=>{
      try{await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients/${id}`,{method:'DELETE'});router.back();}catch{}}}]);
  };

  const stC = (st: string) => st==='pending'?'#FFA500':st==='cleared'?'#4CAF50':'#9E9E9E';

  if (loading) return <View style={st.center}><ActivityIndicator size="large" color="#007AFF" /></View>;
  if (!pt) return null;

  const mh=pt.medical_history||{}; const bw=pt.blood_work||{}; const mc=pt.medication_checklist||{};
  const inv=pt.investigations||{}; const pp=pt.procedure_planned||{};
  const dBSA=pt.bsa||cBSA(); const dGFR=pt.gfr||cGFR();

  const Chk = ({on,red}:{on:boolean;red?:boolean}) => (<View style={[st.cb, on?(red?st.cbRed:st.cbBlue):st.cbGrey]}>{on&&<Ionicons name="checkmark" size={14} color="#FFF"/>}</View>);

  return (
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={st.container}>
      <ScrollView>
        {/* Header */}
        <View style={st.hdr}>
          <TouchableOpacity testID="back-button" style={st.backBtn} onPress={()=>router.back()}><Ionicons name="arrow-back" size={24} color="#FFF"/></TouchableOpacity>
          <View style={st.hdrC}><Text style={st.hdrN}>{pt.name}</Text><Text style={st.hdrM}>{pt.age}yrs  {pt.gender}  MRN:{pt.mrn}</Text>
            <View style={[st.sBadge,{backgroundColor:stC(pt.status)}]}><Text style={st.sText}>{pt.status.toUpperCase()}</Text></View></View>
          <View style={st.hdrA}>
            <TouchableOpacity testID="edit-patient-btn" style={st.hdrABtn} onPress={()=>setEditing(!editing)}><Ionicons name={editing?'close':'create'} size={22} color="#FFF"/></TouchableOpacity>
            <TouchableOpacity testID="delete-patient-btn" style={st.hdrABtn} onPress={handleDelete}><Ionicons name="trash" size={22} color="#FF6B6B"/></TouchableOpacity>
          </View>
        </View>

        {/* Contact */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="call" size={16} color="#007AFF"/>  Contact</Text>
          <IRow icon="call-outline" l="Phone" v={pt.contact}/>{pt.email?<IRow icon="mail-outline" l="Email" v={pt.email}/>:null}</View>

        {/* Body Measurements + Vitals */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="body" size={16} color="#007AFF"/>  Body Measurements & Vitals</Text>
          {editing?(
            <>
              <View style={st.rg}>
                <View style={{width:'30%'}}><Text style={st.eLbl}>Ht(ft)</Text><TextInput style={st.eInp} value={eHtFt} onChangeText={setEHtFt} keyboardType="numeric"/></View>
                <View style={{width:'30%'}}><Text style={st.eLbl}>Ht(in)</Text><TextInput style={st.eInp} value={eHtIn} onChangeText={setEHtIn} keyboardType="numeric"/></View>
                <View style={{width:'35%'}}><Text style={st.eLbl}>Wt(kg)</Text><TextInput style={st.eInp} value={eWt} onChangeText={setEWt} keyboardType="decimal-pad"/></View>
              </View>
              <View style={[st.rg,{marginTop:10}]}>
                <View style={st.f1}><Text style={st.eLbl}>BP</Text><TextInput style={st.eInp} value={eBP} onChangeText={setEBP}/></View>
                <View style={st.f1}><Text style={st.eLbl}>HR</Text><TextInput style={st.eInp} value={eHR} onChangeText={setEHR}/></View>
              </View>
              <View style={st.rg}>
                <View style={st.f1}><Text style={st.eLbl}>Temp</Text><TextInput style={st.eInp} value={eTemp} onChangeText={setETemp}/></View>
                <View style={st.f1}><Text style={st.eLbl}>SaO2</Text><TextInput style={st.eInp} value={eSao2} onChangeText={setESao2}/></View>
              </View>
            </>
          ):(
            <>
              <View style={st.rg}>
                <MC l="Height" v={pt.height_feet?`${pt.height_feet}'${pt.height_inches||0}"`:'--'}/>
                <MC l="Weight" v={pt.weight_kg?`${pt.weight_kg}kg`:'--'}/>
                <MC l="BSA" v={dBSA?`${dBSA}m²`:'--'}/>
                <MC l="GFR" v={dGFR?`${dGFR}`:'--'} sub="mL/min"/>
              </View>
              <View style={[st.vitR,{marginTop:10}]}>
                <VC icon="heart" l="BP" v={pt.blood_pressure||'--'} c="#FF6B6B"/>
                <VC icon="pulse" l="HR" v={pt.heart_rate||'--'} c="#4CAF50"/>
                <VC icon="thermometer" l="Temp" v={pt.temperature||'--'} c="#FFA500"/>
                <VC icon="cloud" l="SaO2" v={pt.room_sao2||'--'} c="#2196F3"/>
              </View>
            </>
          )}
        </View>

        {/* Medical History - 2 col */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="clipboard" size={16} color="#007AFF"/>  Medical History</Text>
          {editing?(
            <View style={st.grid}>{MED_CONDS.map(c=>(
              <TouchableOpacity key={c.key} style={st.gridI} onPress={()=>setEMh((p:any)=>({...p,[c.key]:!p[c.key]}))}><Chk on={eMh[c.key]} red/><Text style={[st.cbLbl,!eMh[c.key]&&st.cbLblG]}>{c.label}</Text></TouchableOpacity>
            ))}</View>
          ):(
            <View style={st.grid}>{MED_CONDS.map(c=>(
              <View key={c.key} style={st.gridI}><Chk on={mh[c.key]} red/><Text style={[st.cbLbl,!mh[c.key]&&st.cbLblG]}>{c.label}</Text></View>
            ))}</View>
          )}
          {pt.previous_surgeries?<IRow icon="medkit-outline" l="Previous Surgeries" v={pt.previous_surgeries}/>:null}
          {pt.allergies?<IRow icon="warning-outline" l="Allergies" v={pt.allergies}/>:null}
        </View>

        {/* Current Medication */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="medkit" size={16} color="#007AFF"/>  Current Medication</Text>
          {editing?(MED_OPTS.map(m=>(
            <View key={m.key}>
              <TouchableOpacity style={st.medR} onPress={()=>{setEMedCk((p:any)=>{const nv=!p[m.key]; if(m.key==='clopidogrel_ticagrelor'&&nv)setShowDatePk(true); if(m.key==='clopidogrel_ticagrelor'&&!nv)setEClopD(''); return{...p,[m.key]:nv};});}}>
                <Chk on={eMedCk[m.key]} red/><Text style={[st.medLbl,!eMedCk[m.key]&&st.cbLblG]}>{m.label}</Text>
              </TouchableOpacity>
              {m.key==='clopidogrel_ticagrelor'&&eMedCk.clopidogrel_ticagrelor&&(
                <TouchableOpacity style={st.dateBtn} onPress={()=>setShowDatePk(true)}><Ionicons name="calendar" size={14} color="#007AFF"/>
                  <Text style={st.dateBtnT}>{eClopD?`Last dose: ${eClopD}`:'Select date'}</Text></TouchableOpacity>)}
            </View>
          ))):(MED_OPTS.map(m=>(
            <View key={m.key}>
              <View style={st.medR}><Chk on={mc[m.key]} red/><Text style={[st.medLbl,!mc[m.key]&&st.cbLblG]}>{m.label}</Text></View>
              {m.key==='clopidogrel_ticagrelor'&&mc.clopidogrel_ticagrelor&&mc.clopidogrel_last_dose&&(
                <View style={st.ldRow}><Ionicons name="calendar" size={14} color="#FF6B6B"/><Text style={st.ldT}>Last dose: {mc.clopidogrel_last_dose}</Text></View>)}
            </View>
          )))}
        </View>

        {/* Blood Work */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="flask" size={16} color="#007AFF"/>  Blood Work</Text>
          {editing?(BW_FIELDS.map(f=>(
            <View key={f.key}><Text style={st.eLbl}>{f.label}</Text><TextInput style={st.eInp} value={eBw[f.key]||''} onChangeText={v=>setEBw((p:any)=>({...p,[f.key]:v}))} placeholder={f.u} keyboardType="decimal-pad"/></View>
          ))):(
            <>{BW_FIELDS.map(f=>(
              <View key={f.key} style={st.bwR}><Text style={st.bwL}>{f.label}</Text><Text style={[st.bwV,!bw[f.key]&&st.bwM]}>{bw[f.key]||'N/R'}</Text>{bw[f.key]?<Text style={st.bwU}>{f.u}</Text>:null}</View>
            ))}
            {dGFR>0&&<View style={st.gfrR}><Ionicons name="calculator" size={14} color="#007AFF"/><Text style={st.gfrT}>GFR: <Text style={{fontWeight:'700',color:'#007AFF'}}>{dGFR} mL/min</Text></Text></View>}</>
          )}
        </View>

        {/* Investigations */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="scan" size={16} color="#007AFF"/>  Investigations</Text>
          {editing?(
            INV_ITEMS.map(it=>(
              <View key={it.key}>
                <TouchableOpacity style={st.medR} onPress={()=>setEInv((p:any)=>({...p,[it.key]:!p[it.key]}))}>
                  <Chk on={eInv[it.key]}/><Text style={[st.medLbl,!eInv[it.key]&&st.cbLblG]}>{it.label}</Text>
                </TouchableOpacity>
                {it.key==='echocardiogram'&&eInv.echocardiogram&&(
                  <View style={st.echoSub}>
                    <TouchableOpacity style={st.efBtn} onPress={()=>setShowEfPk(true)}>
                      <Text style={st.efBtnT}>EF: {eInv.echo_ef?`${eInv.echo_ef}%`:'Select'}</Text><Ionicons name="chevron-down" size={14} color="#007AFF"/>
                    </TouchableOpacity>
                    <TouchableOpacity style={st.mrRow} onPress={()=>setEInv((p:any)=>({...p,mr:!p.mr}))}>
                      <Chk on={eInv.mr} red/><Text style={[st.medLbl,!eInv.mr&&st.cbLblG]}>MR (Mitral Regurgitation)</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          ):(
            INV_ITEMS.map(it=>(
              <View key={it.key}>
                <View style={st.medR}><Chk on={inv[it.key]}/><Text style={[st.medLbl,!inv[it.key]&&st.cbLblG]}>{it.label}</Text></View>
                {it.key==='echocardiogram'&&inv.echocardiogram&&(
                  <View style={st.echoSub}>
                    {inv.echo_ef&&<View style={st.efDisp}><Text style={st.efDispT}>EF: <Text style={{fontWeight:'700'}}>{inv.echo_ef}%</Text></Text></View>}
                    <View style={st.mrRow}><Chk on={inv.mr} red/><Text style={[st.medLbl,!inv.mr&&st.cbLblG]}>MR (Mitral Regurgitation)</Text></View>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* Procedure Planned */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="construct" size={16} color="#007AFF"/>  Procedure Planned</Text>
          {editing?(
            <>
              <Text style={st.eLbl}>Procedure</Text><TextInput style={st.eInp} value={eProc} onChangeText={setEProc} placeholder="e.g. CABG"/>
              <Text style={st.eLbl}>Choice of Valve</Text><TextInput style={st.eInp} value={eValve} onChangeText={setEValve} placeholder="Enter valve type"/>
              <TouchableOpacity style={st.medR} onPress={()=>setERobot(!eRobot)}><Chk on={eRobot}/><Text style={[st.medLbl,!eRobot&&st.cbLblG]}>Robotics</Text></TouchableOpacity>
            </>
          ):(
            <>
              <IRow icon="cut-outline" l="Procedure" v={pp.procedure_description||pt.procedure_type||'Not specified'}/>
              {pp.valve_choice?<IRow icon="heart-half-outline" l="Valve Choice" v={pp.valve_choice}/>:null}
              <View style={st.medR}><Chk on={pp.robotics}/><Text style={[st.medLbl,!pp.robotics&&st.cbLblG]}>Robotics</Text></View>
            </>
          )}
        </View>

        {/* Surgery Schedule */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="calendar" size={16} color="#007AFF"/>  Surgery Schedule</Text>
          {editing?(
            <>
              <Text style={st.eLbl}>Surgery Date</Text>
              <TouchableOpacity testID="edit-surg-date" style={st.dateBtn} onPress={()=>setShowSurgDatePk(true)}>
                <Ionicons name="calendar" size={16} color="#007AFF"/>
                <Text style={st.dateBtnT}>{eSurgDate?new Date(eSurgDate+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}):'Select surgery date'}</Text>
              </TouchableOpacity>
            </>
          ):(
            <IRow icon="calendar-outline" l="Date" v={pt.surgery_date?new Date(pt.surgery_date+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}):'Not scheduled'}/>
          )}
          <IRow icon="person-outline" l="Surgeon" v={pt.surgeon_name||'Not assigned'}/>
        </View>

        {/* Notes & Status */}
        <View style={st.sec}><Text style={st.secT}><Ionicons name="document-text" size={16} color="#007AFF"/>  Notes & Status</Text>
          {editing?(<>
            <Text style={st.eLbl}>Status</Text>
            <View style={st.sRow}>{['pending','cleared','completed'].map(ss=>(<TouchableOpacity key={ss} style={[st.sChip,eStatus===ss&&{backgroundColor:stC(ss)}]} onPress={()=>setEStatus(ss)}><Text style={[st.sChipT,eStatus===ss&&{color:'#FFF'}]}>{ss.charAt(0).toUpperCase()+ss.slice(1)}</Text></TouchableOpacity>))}</View>
            <Text style={st.eLbl}>Notes</Text><TextInput style={[st.eInp,{height:70,textAlignVertical:'top'}]} value={eNotes} onChangeText={setENotes} multiline/>
          </>):(<IRow icon="document-text-outline" l="Notes" v={pt.notes||'No notes'}/>)}
        </View>

        {editing&&<TouchableOpacity testID="save-patient-btn" style={[st.saveBtn,saving&&{opacity:0.6}]} onPress={handleSave} disabled={saving}><Text style={st.saveBtnT}>{saving?'Saving...':'Save Changes'}</Text></TouchableOpacity>}
        <View style={{height:40}}/>

        {/* Date Picker */}
        <Modal visible={showDatePk} transparent animationType="slide">
          <View style={st.mo}><View style={st.mc}><Text style={st.mtitle}>Last Dose Date</Text>
            <ScrollView style={{maxHeight:300}}>{genDates().map(d=>(
              <TouchableOpacity key={d} style={[st.dOpt,eClopD===d&&st.dOptOn]} onPress={()=>{setEClopD(d);setShowDatePk(false);}}>
                <Text style={[st.dOptT,eClopD===d&&{color:'#FFF',fontWeight:'600'}]}>{new Date(d+'T00:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</Text>
              </TouchableOpacity>))}</ScrollView>
            <TouchableOpacity style={st.mCl} onPress={()=>setShowDatePk(false)}><Text style={st.mClT}>Cancel</Text></TouchableOpacity>
          </View></View>
        </Modal>
        {/* EF Picker */}
        <Modal visible={showEfPk} transparent animationType="slide">
          <View style={st.mo}><View style={st.mc}><Text style={st.mtitle}>Ejection Fraction (%)</Text>
            {EF_VALS.map(v=>(<TouchableOpacity key={v} style={[st.dOpt,eInv.echo_ef===v&&st.dOptOn]} onPress={()=>{setEInv((p:any)=>({...p,echo_ef:v}));setShowEfPk(false);}}>
              <Text style={[{fontSize:20,fontWeight:'600',color:'#333',textAlign:'center'},eInv.echo_ef===v&&{color:'#FFF'}]}>{v}%</Text></TouchableOpacity>))}
            <TouchableOpacity style={st.mCl} onPress={()=>setShowEfPk(false)}><Text style={st.mClT}>Cancel</Text></TouchableOpacity>
          </View></View>
        </Modal>
        {/* Surgery Date Picker */}
        <Modal visible={showSurgDatePk} transparent animationType="slide">
          <View style={st.mo}><View style={st.mc}><Text style={st.mtitle}>Select Surgery Date</Text>
            <ScrollView style={{maxHeight:350}}>{genFutureDates().map(d=>(
              <TouchableOpacity key={d} style={[st.dOpt,eSurgDate===d&&st.dOptOn]} onPress={()=>{setESurgDate(d);setShowSurgDatePk(false);}}>
                <Text style={[st.dOptT,eSurgDate===d&&{color:'#FFF',fontWeight:'600'}]}>{new Date(d+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</Text>
              </TouchableOpacity>))}</ScrollView>
            <TouchableOpacity style={st.mCl} onPress={()=>setShowSurgDatePk(false)}><Text style={st.mClT}>Cancel</Text></TouchableOpacity>
          </View></View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function IRow({icon,l,v}:{icon:any;l:string;v:string}) {
  return <View style={st.iRow}><Ionicons name={icon} size={16} color="#888"/><View style={st.iC}><Text style={st.iL}>{l}</Text><Text style={st.iV}>{v}</Text></View></View>;
}
function VC({icon,l,v,c}:{icon:any;l:string;v:string;c:string}) {
  return <View style={st.vCard}><Ionicons name={icon} size={20} color={c}/><Text style={st.vVal}>{v}</Text><Text style={st.vLbl}>{l}</Text></View>;
}
function MC({l,v,sub}:{l:string;v:string;sub?:string}) {
  return <View style={st.mCard}><Text style={st.mCardL}>{l}</Text><Text style={st.mCardV}>{v}</Text>{sub?<Text style={st.mCardS}>{sub}</Text>:null}</View>;
}

const st = StyleSheet.create({
  container:{flex:1,backgroundColor:'#F5F5F5'}, center:{flex:1,justifyContent:'center',alignItems:'center'},
  hdr:{backgroundColor:'#007AFF',padding:20,paddingTop:48,flexDirection:'row',alignItems:'flex-start'},
  backBtn:{width:40,height:40,borderRadius:20,backgroundColor:'rgba(255,255,255,0.2)',justifyContent:'center',alignItems:'center',marginRight:12},
  hdrC:{flex:1}, hdrN:{fontSize:22,fontWeight:'bold',color:'#FFF',marginBottom:4}, hdrM:{fontSize:13,color:'rgba(255,255,255,0.85)',marginBottom:8},
  sBadge:{alignSelf:'flex-start',paddingHorizontal:12,paddingVertical:4,borderRadius:12}, sText:{fontSize:12,color:'#FFF',fontWeight:'700'},
  hdrA:{flexDirection:'column',gap:8}, hdrABtn:{width:40,height:40,borderRadius:20,backgroundColor:'rgba(255,255,255,0.2)',justifyContent:'center',alignItems:'center'},
  sec:{backgroundColor:'#FFF',margin:12,marginBottom:0,borderRadius:12,padding:16},
  secT:{fontSize:15,fontWeight:'700',color:'#333',marginBottom:12},
  iRow:{flexDirection:'row',alignItems:'flex-start',paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#F0F0F0'},
  iC:{marginLeft:10,flex:1}, iL:{fontSize:11,color:'#999'}, iV:{fontSize:14,color:'#333'},
  rg:{flexDirection:'row',gap:8}, f1:{flex:1},
  mCard:{flex:1,backgroundColor:'#F8F8F8',borderRadius:10,padding:10,alignItems:'center'},
  mCardL:{fontSize:10,color:'#999',fontWeight:'600'}, mCardV:{fontSize:15,fontWeight:'700',color:'#333',marginTop:2}, mCardS:{fontSize:9,color:'#999'},
  vitR:{flexDirection:'row',justifyContent:'space-between'},
  vCard:{alignItems:'center',backgroundColor:'#F8F8F8',borderRadius:10,padding:12,width:'23%'},
  vVal:{fontSize:14,fontWeight:'700',color:'#333',marginTop:4}, vLbl:{fontSize:10,color:'#999',marginTop:2},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:4},
  gridI:{flexDirection:'row',alignItems:'center',width:'48%',paddingVertical:6},
  cb:{width:22,height:22,borderRadius:5,justifyContent:'center',alignItems:'center',marginRight:8},
  cbRed:{backgroundColor:'#E53935'}, cbBlue:{backgroundColor:'#007AFF'}, cbGrey:{backgroundColor:'#D5D5D5'},
  cbLbl:{fontSize:13,color:'#333',fontWeight:'500'}, cbLblG:{color:'#AAA'},
  medR:{flexDirection:'row',alignItems:'center',paddingVertical:9,borderBottomWidth:1,borderBottomColor:'#F0F0F0'},
  medLbl:{fontSize:14,color:'#333',fontWeight:'500'},
  dateBtn:{flexDirection:'row',alignItems:'center',backgroundColor:'#F0F7FF',padding:8,borderRadius:8,marginLeft:30,marginBottom:4,gap:5},
  dateBtnT:{fontSize:12,color:'#007AFF',fontWeight:'500'},
  ldRow:{flexDirection:'row',alignItems:'center',marginLeft:30,marginBottom:4,gap:5}, ldT:{fontSize:12,color:'#FF6B6B',fontWeight:'600'},
  bwR:{flexDirection:'row',alignItems:'center',paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#F0F0F0'},
  bwL:{flex:1,fontSize:13,color:'#666'}, bwV:{fontSize:15,fontWeight:'700',color:'#333',marginRight:4}, bwM:{color:'#CCC',fontWeight:'400',fontStyle:'italic'}, bwU:{fontSize:11,color:'#999'},
  gfrR:{flexDirection:'row',alignItems:'center',backgroundColor:'#F0F7FF',padding:8,borderRadius:8,marginTop:8,gap:5}, gfrT:{fontSize:13,color:'#333'},
  echoSub:{marginLeft:30,marginBottom:4},
  efBtn:{flexDirection:'row',alignItems:'center',backgroundColor:'#F0F7FF',padding:8,borderRadius:8,gap:5,marginBottom:4},
  efBtnT:{fontSize:13,color:'#007AFF',fontWeight:'600'},
  efDisp:{backgroundColor:'#F0F7FF',padding:8,borderRadius:8,marginBottom:4}, efDispT:{fontSize:14,color:'#333'},
  mrRow:{flexDirection:'row',alignItems:'center',paddingVertical:6},
  eLbl:{fontSize:12,fontWeight:'600',color:'#444',marginTop:8,marginBottom:4},
  eInp:{backgroundColor:'#F5F5F5',borderRadius:8,padding:10,fontSize:14,borderWidth:1,borderColor:'#E0E0E0'},
  sRow:{flexDirection:'row',gap:8},
  sChip:{paddingHorizontal:14,paddingVertical:7,borderRadius:20,borderWidth:1,borderColor:'#E0E0E0'},
  sChipT:{fontSize:13,color:'#666'},
  saveBtn:{backgroundColor:'#007AFF',margin:12,borderRadius:12,padding:16,alignItems:'center'},
  saveBtnT:{color:'#FFF',fontSize:16,fontWeight:'600'},
  mo:{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'flex-end'},
  mc:{backgroundColor:'#FFF',borderTopLeftRadius:20,borderTopRightRadius:20,padding:20,maxHeight:'60%'},
  mtitle:{fontSize:18,fontWeight:'700',color:'#333',marginBottom:16,textAlign:'center'},
  dOpt:{paddingVertical:14,paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'#F0F0F0',borderRadius:8},
  dOptOn:{backgroundColor:'#007AFF'}, dOptT:{fontSize:16,color:'#333'},
  mCl:{marginTop:12,padding:14,alignItems:'center',backgroundColor:'#F5F5F5',borderRadius:12},
  mClT:{fontSize:16,color:'#666',fontWeight:'600'},
});
