import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, Modal, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const MEDICAL_CONDITIONS = [
  { key: 'hypertension', label: 'Hypertension' }, { key: 'diabetes', label: 'Diabetes' },
  { key: 'smoking', label: 'Smoking' }, { key: 'stroke', label: 'Stroke' },
  { key: 'pci', label: 'PCI' }, { key: 'rib_fracture', label: 'Rib Fracture' },
  { key: 'renal_failure', label: 'Renal Failure' },
];
const MEDICATION_OPTIONS = [
  { key: 'beta_blocker', label: 'Beta Blocker' }, { key: 'ace_inhibitor', label: 'ACE Inhibitor' },
  { key: 'anticoagulation', label: 'Anticoagulation' }, { key: 'clopidogrel_ticagrelor', label: 'Clopidogrel / Ticagrelor' },
];
const BLOOD_WORK_FIELDS = [
  { key: 'blood_urea', label: 'Blood Urea', ph: 'mg/dL' }, { key: 'serum_creatinine', label: 'Serum Creatinine', ph: 'mg/dL' },
  { key: 'hb', label: 'Hb', ph: 'g/dL' }, { key: 'hba1c', label: 'HbA1C', ph: '%' },
  { key: 'homocysteine', label: 'Homocysteine', ph: 'µmol/L' }, { key: 'ldl', label: 'LDL', ph: 'mg/dL' },
];
const ECHO_EF_VALUES = [25, 30, 35, 40, 45, 50];
const INVESTIGATION_ITEMS = [
  { key: 'echocardiogram', label: 'Echocardiogram' }, { key: 'cxr', label: 'CXR' },
  { key: 'ct_scan', label: 'CT Scan' }, { key: 'pft', label: 'PFT' },
];

function calcGFR(age: number, wt: number, cr: number, female: boolean) {
  if (!age || !wt || !cr || cr <= 0) return 0;
  let g = ((140 - age) * wt) / (72 * cr); if (female) g *= 0.85;
  return Math.round(g * 10) / 10;
}
function calcBSA(cm: number, kg: number) {
  if (!cm || !kg) return 0;
  return Math.round(0.007184 * Math.pow(cm, 0.725) * Math.pow(kg, 0.425) * 100) / 100;
}
function ftToCm(ft: number, inch: number) { return (ft * 12 + inch) * 2.54; }
function genDates() {
  const d = []; const t = new Date();
  for (let i = 0; i < 30; i++) { const x = new Date(t); x.setDate(t.getDate() - i); d.push(x.toISOString().split('T')[0]); }
  return d;
}
function genFutureDates() {
  const d = []; const t = new Date();
  for (let i = 0; i <= 90; i++) { const x = new Date(t); x.setDate(t.getDate() + i); d.push(x.toISOString().split('T')[0]); }
  return d;
}

export default function AddPatientScreen() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(''); const [age, setAge] = useState(''); const [gender, setGender] = useState('Male');
  const [contact, setContact] = useState(''); const [email, setEmail] = useState(''); const [mrn, setMrn] = useState('');
  const [htFt, setHtFt] = useState(''); const [htIn, setHtIn] = useState(''); const [wt, setWt] = useState('');
  const [bsa, setBsa] = useState(0); const [gfr, setGfr] = useState(0);
  const [bp, setBp] = useState(''); const [hr, setHr] = useState(''); const [temp, setTemp] = useState(''); const [sao2, setSao2] = useState('');
  const [mh, setMh] = useState<Record<string, boolean>>({ hypertension: false, diabetes: false, smoking: false, stroke: false, pci: false, rib_fracture: false, renal_failure: false });
  const [prevSurg, setPrevSurg] = useState(''); const [allergies, setAllergies] = useState('');
  const [medCk, setMedCk] = useState<Record<string, boolean>>({ beta_blocker: false, ace_inhibitor: false, anticoagulation: false, clopidogrel_ticagrelor: false });
  const [clopDate, setClopDate] = useState(''); const [showDatePk, setShowDatePk] = useState(false);
  const [bw, setBw] = useState<Record<string, string>>({ blood_urea: '', serum_creatinine: '', hb: '', hba1c: '', homocysteine: '', ldl: '' });
  const [inv, setInv] = useState<Record<string, any>>({ echocardiogram: false, echo_ef: null, mr: false, cxr: false, ct_scan: false, pft: false });
  const [showEfPicker, setShowEfPicker] = useState(false);
  const [showSurgDatePk, setShowSurgDatePk] = useState(false);
  const [procDesc, setProcDesc] = useState(''); const [valveChoice, setValveChoice] = useState(''); const [robotics, setRobotics] = useState(false);
  const [surgDate, setSurgDate] = useState(''); const [surgeonName, setSurgeonName] = useState(''); const [notes, setNotes] = useState('');

  useEffect(() => { setBsa(calcBSA(ftToCm(parseInt(htFt)||0, parseInt(htIn)||0), parseFloat(wt)||0)); }, [htFt, htIn, wt]);
  useEffect(() => { setGfr(calcGFR(parseInt(age)||0, parseFloat(wt)||0, parseFloat(bw.serum_creatinine)||0, gender==='Female')); }, [age, wt, bw.serum_creatinine, gender]);

  const handleSubmit = async () => {
    if (!name || !age || !mrn || !contact) { Alert.alert('Error', 'Fill required fields: Name, Age, MRN, Contact'); return; }
    setLoading(true);
    try {
      const r = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/patients`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, age: parseInt(age), gender, contact, email, mrn,
          height_feet: parseInt(htFt)||null, height_inches: parseInt(htIn)||null, weight_kg: parseFloat(wt)||null,
          bsa: bsa||null, gfr: gfr||null,
          blood_pressure: bp, heart_rate: hr, temperature: temp, room_sao2: sao2,
          medical_history: mh, previous_surgeries: prevSurg, allergies,
          medication_checklist: { ...medCk, clopidogrel_last_dose: clopDate||null }, medications: [],
          blood_work: bw, investigations: inv,
          procedure_planned: { procedure_description: procDesc, valve_choice: valveChoice, robotics },
          surgery_date: surgDate, procedure_type: procDesc, surgeon_name: surgeonName, notes, status: 'pending',
        }),
      });
      if (!r.ok) throw new Error('Failed');
      Alert.alert('Success', 'Patient added', [{ text: 'OK', onPress: resetForm }]);
    } catch { Alert.alert('Error', 'Failed to add patient'); } finally { setLoading(false); }
  };

  const resetForm = () => {
    setName(''); setAge(''); setGender('Male'); setContact(''); setEmail(''); setMrn('');
    setHtFt(''); setHtIn(''); setWt(''); setBp(''); setHr(''); setTemp(''); setSao2('');
    setMh({ hypertension: false, diabetes: false, smoking: false, stroke: false, pci: false, rib_fracture: false, renal_failure: false });
    setPrevSurg(''); setAllergies('');
    setMedCk({ beta_blocker: false, ace_inhibitor: false, anticoagulation: false, clopidogrel_ticagrelor: false }); setClopDate('');
    setBw({ blood_urea: '', serum_creatinine: '', hb: '', hba1c: '', homocysteine: '', ldl: '' });
    setInv({ echocardiogram: false, echo_ef: null, mr: false, cxr: false, ct_scan: false, pft: false });
    setProcDesc(''); setValveChoice(''); setRobotics(false); setSurgDate(''); setSurgeonName(''); setNotes('');
  };

  const Chk = ({ on, red }: { on: boolean; red?: boolean }) => (
    <View style={[s.cb, on ? (red ? s.cbRed : s.cbBlue) : s.cbGrey]}>{on && <Ionicons name="checkmark" size={14} color="#FFF" />}</View>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.container}>
      <ScrollView contentContainerStyle={s.content}>
        {/* Basic Info */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="person" size={18} color="#007AFF" />  Basic Information</Text>
          <Text style={s.lbl}>Name *</Text>
          <TextInput testID="input-name" style={s.inp} value={name} onChangeText={setName} placeholder="Full name" />
          <View style={s.row}>
            <View style={s.f1}><Text style={s.lbl}>Age *</Text><TextInput testID="input-age" style={s.inp} value={age} onChangeText={setAge} placeholder="Age" keyboardType="numeric" /></View>
            <View style={s.f1}><Text style={s.lbl}>Gender *</Text>
              <View style={s.chipRow}>{['Male','Female','Other'].map(g=>(<TouchableOpacity key={g} style={[s.chip, gender===g&&s.chipOn]} onPress={()=>setGender(g)}><Text style={[s.chipT, gender===g&&s.chipTOn]}>{g}</Text></TouchableOpacity>))}</View>
            </View>
          </View>
          <Text style={s.lbl}>Contact *</Text><TextInput testID="input-contact" style={s.inp} value={contact} onChangeText={setContact} placeholder="Phone" keyboardType="phone-pad" />
          <Text style={s.lbl}>Email</Text><TextInput style={s.inp} value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" />
          <Text style={s.lbl}>MRN *</Text><TextInput testID="input-mrn" style={s.inp} value={mrn} onChangeText={setMrn} placeholder="Medical Record Number" />
        </View>

        {/* Body Measurements + Vitals together */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="body" size={18} color="#007AFF" />  Body Measurements & Vitals</Text>
          <View style={s.row}>
            <View style={{width:'30%'}}><Text style={s.lbl}>Ht (ft)</Text><TextInput style={s.inp} value={htFt} onChangeText={setHtFt} placeholder="5" keyboardType="numeric" /></View>
            <View style={{width:'30%'}}><Text style={s.lbl}>Ht (in)</Text><TextInput style={s.inp} value={htIn} onChangeText={setHtIn} placeholder="8" keyboardType="numeric" /></View>
            <View style={{width:'35%'}}><Text style={s.lbl}>Wt (kg)</Text><TextInput style={s.inp} value={wt} onChangeText={setWt} placeholder="70" keyboardType="decimal-pad" /></View>
          </View>
          <View style={s.calcRow}>
            <View style={s.calcCard}><Text style={s.calcL}>BSA</Text><Text style={s.calcV}>{bsa>0?`${bsa} m²`:'--'}</Text></View>
            <View style={s.calcCard}><Text style={s.calcL}>GFR</Text><Text style={s.calcV}>{gfr>0?`${gfr}`:'--'}</Text><Text style={s.calcH}>mL/min</Text></View>
          </View>
          {/* Vitals */}
          <View style={[s.row, {marginTop:16}]}>
            <View style={s.f1}><Text style={s.lbl}>BP</Text><TextInput style={s.inp} value={bp} onChangeText={setBp} placeholder="120/80" /></View>
            <View style={s.f1}><Text style={s.lbl}>HR</Text><TextInput style={s.inp} value={hr} onChangeText={setHr} placeholder="72 bpm" /></View>
          </View>
          <View style={s.row}>
            <View style={s.f1}><Text style={s.lbl}>Temp</Text><TextInput style={s.inp} value={temp} onChangeText={setTemp} placeholder="98.6°F" /></View>
            <View style={s.f1}><Text style={s.lbl}>Room Air SaO2</Text><TextInput testID="input-sao2" style={s.inp} value={sao2} onChangeText={setSao2} placeholder="98%" keyboardType="decimal-pad" /></View>
          </View>
        </View>

        {/* Medical History - 2 columns */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="clipboard" size={18} color="#007AFF" />  Medical History</Text>
          <View style={s.grid}>{MEDICAL_CONDITIONS.map(c=>(
            <TouchableOpacity key={c.key} testID={`mh-${c.key}`} style={s.gridItem} onPress={()=>setMh(p=>({...p,[c.key]:!p[c.key]}))}>
              <Chk on={mh[c.key]} red /><Text style={[s.cbLbl, !mh[c.key]&&s.cbLblG]}>{c.label}</Text>
            </TouchableOpacity>
          ))}</View>
          <Text style={[s.lbl,{marginTop:14}]}>Previous Surgeries</Text>
          <TextInput style={[s.inp,s.ta]} value={prevSurg} onChangeText={setPrevSurg} placeholder="List previous surgeries" multiline />
          <Text style={s.lbl}>Allergies</Text>
          <TextInput style={[s.inp,s.ta]} value={allergies} onChangeText={setAllergies} placeholder="Drug / food allergies" multiline />
        </View>

        {/* Current Medication */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="medkit" size={18} color="#007AFF" />  Current Medication</Text>
          {MEDICATION_OPTIONS.map(m=>(
            <View key={m.key}>
              <TouchableOpacity testID={`med-${m.key}`} style={s.medRow} onPress={()=>{
                setMedCk(p=>{const nv=!p[m.key]; if(m.key==='clopidogrel_ticagrelor'&&nv)setShowDatePk(true); if(m.key==='clopidogrel_ticagrelor'&&!nv)setClopDate(''); return{...p,[m.key]:nv};});
              }}><Chk on={medCk[m.key]} red /><Text style={[s.medLbl, !medCk[m.key]&&s.cbLblG]}>{m.label}</Text></TouchableOpacity>
              {m.key==='clopidogrel_ticagrelor'&&medCk.clopidogrel_ticagrelor&&(
                <TouchableOpacity testID="clop-date" style={s.dateBtn} onPress={()=>setShowDatePk(true)}>
                  <Ionicons name="calendar" size={16} color="#007AFF" />
                  <Text style={s.dateBtnT}>{clopDate?`Last dose: ${clopDate}`:'Select last dose date'}</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>

        {/* Blood Work */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="flask" size={18} color="#007AFF" />  Blood Work</Text>
          <View style={s.badge}><Ionicons name="alert-circle" size={14} color="#FF6B6B" /><Text style={s.badgeT}>All parameters mandatory</Text></View>
          {BLOOD_WORK_FIELDS.map(f=>(
            <View key={f.key}><Text style={s.lbl}>{f.label} *</Text>
              <TextInput testID={`bw-${f.key}`} style={s.inp} value={bw[f.key]} onChangeText={v=>setBw(p=>({...p,[f.key]:v}))} placeholder={f.ph} keyboardType="decimal-pad" />
            </View>
          ))}
          {gfr>0&&<View style={s.gfrCard}><Ionicons name="calculator" size={16} color="#007AFF" /><Text style={s.gfrT}>Auto GFR: <Text style={{fontWeight:'700',color:'#007AFF'}}>{gfr} mL/min</Text></Text></View>}
        </View>

        {/* Investigations */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="scan" size={18} color="#007AFF" />  Investigations</Text>
          {INVESTIGATION_ITEMS.map(it=>(
            <View key={it.key}>
              <TouchableOpacity testID={`inv-${it.key}`} style={s.medRow} onPress={()=>{
                setInv(p=>{const nv={...p,[it.key]:!p[it.key]}; if(it.key==='echocardiogram'&&nv.echocardiogram&&!nv.echo_ef)setShowEfPicker(true); return nv;});
              }}><Chk on={inv[it.key]} /><Text style={[s.medLbl, !inv[it.key]&&s.cbLblG]}>{it.label}</Text></TouchableOpacity>
              {it.key==='echocardiogram'&&inv.echocardiogram&&(
                <View style={s.echoSub}>
                  <TouchableOpacity testID="echo-ef-picker" style={s.efBtn} onPress={()=>setShowEfPicker(true)}>
                    <Text style={s.efBtnT}>EF: {inv.echo_ef?`${inv.echo_ef}%`:'Select'}</Text>
                    <Ionicons name="chevron-down" size={16} color="#007AFF" />
                  </TouchableOpacity>
                  <TouchableOpacity testID="inv-mr" style={s.mrRow} onPress={()=>setInv(p=>({...p,mr:!p.mr}))}>
                    <Chk on={inv.mr} red /><Text style={[s.medLbl, !inv.mr&&s.cbLblG]}>MR (Mitral Regurgitation)</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Procedure Planned */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="construct" size={18} color="#007AFF" />  Procedure Planned</Text>
          <Text style={s.lbl}>Procedure Description</Text>
          <TextInput testID="input-proc-desc" style={s.inp} value={procDesc} onChangeText={setProcDesc} placeholder="e.g. CABG, Valve Replacement" />
          <Text style={s.lbl}>Choice of Valve</Text>
          <TextInput testID="input-valve" style={s.inp} value={valveChoice} onChangeText={setValveChoice} placeholder="Enter valve type" />
          <TouchableOpacity testID="robotics-toggle" style={s.medRow} onPress={()=>setRobotics(!robotics)}>
            <Chk on={robotics} /><Text style={[s.medLbl, !robotics&&s.cbLblG]}>Robotics</Text>
          </TouchableOpacity>
        </View>

        {/* Surgery Schedule */}
        <View style={s.sec}>
          <Text style={s.secT}><Ionicons name="calendar" size={18} color="#007AFF" />  Surgery Schedule</Text>
          <Text style={s.lbl}>Surgery Date</Text>
          <TouchableOpacity testID="surg-date-picker" style={s.dateBtn} onPress={()=>setShowSurgDatePk(true)}>
            <Ionicons name="calendar" size={18} color="#007AFF" />
            <Text style={s.dateBtnT}>{surgDate?new Date(surgDate+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}):'Select surgery date'}</Text>
          </TouchableOpacity>
          <Text style={s.lbl}>Surgeon Name</Text><TextInput style={s.inp} value={surgeonName} onChangeText={setSurgeonName} placeholder="Dr. Name" />
          <Text style={s.lbl}>Notes</Text><TextInput style={[s.inp,s.ta]} value={notes} onChangeText={setNotes} placeholder="Additional notes" multiline />
        </View>

        <TouchableOpacity testID="submit-patient-btn" style={[s.submitBtn, loading&&{opacity:0.6}]} onPress={handleSubmit} disabled={loading}>
          <Text style={s.submitBtnT}>{loading?'Adding...':'Add Patient'}</Text>
        </TouchableOpacity>

        {/* Date Picker Modal */}
        <Modal visible={showDatePk} transparent animationType="slide">
          <View style={s.mo}><View style={s.mc}>
            <Text style={s.mt}>Select Last Dose Date</Text>
            <ScrollView style={{maxHeight:300}}>{genDates().map(d=>(
              <TouchableOpacity key={d} style={[s.dOpt, clopDate===d&&s.dOptOn]} onPress={()=>{setClopDate(d);setShowDatePk(false);}}>
                <Text style={[s.dOptT, clopDate===d&&{color:'#FFF',fontWeight:'600'}]}>{new Date(d+'T00:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</Text>
              </TouchableOpacity>
            ))}</ScrollView>
            <TouchableOpacity style={s.mClose} onPress={()=>setShowDatePk(false)}><Text style={s.mCloseT}>Cancel</Text></TouchableOpacity>
          </View></View>
        </Modal>

        {/* EF Picker Modal */}
        <Modal visible={showEfPicker} transparent animationType="slide">
          <View style={s.mo}><View style={s.mc}>
            <Text style={s.mt}>Select Ejection Fraction (%)</Text>
            {ECHO_EF_VALUES.map(v=>(
              <TouchableOpacity key={v} style={[s.dOpt, inv.echo_ef===v&&s.dOptOn]} onPress={()=>{setInv(p=>({...p,echo_ef:v}));setShowEfPicker(false);}}>
                <Text style={[s.efOptT, inv.echo_ef===v&&{color:'#FFF',fontWeight:'700'}]}>{v}%</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={s.mClose} onPress={()=>setShowEfPicker(false)}><Text style={s.mCloseT}>Cancel</Text></TouchableOpacity>
          </View></View>
        </Modal>

        {/* Surgery Date Picker Modal */}
        <Modal visible={showSurgDatePk} transparent animationType="slide">
          <View style={s.mo}><View style={s.mc}>
            <Text style={s.mt}>Select Surgery Date</Text>
            <ScrollView style={{maxHeight:350}}>{genFutureDates().map(d=>(
              <TouchableOpacity key={d} style={[s.dOpt, surgDate===d&&s.dOptOn]} onPress={()=>{setSurgDate(d);setShowSurgDatePk(false);}}>
                <Text style={[s.dOptT, surgDate===d&&{color:'#FFF',fontWeight:'600'}]}>{new Date(d+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</Text>
              </TouchableOpacity>
            ))}</ScrollView>
            <TouchableOpacity style={s.mClose} onPress={()=>setShowSurgDatePk(false)}><Text style={s.mCloseT}>Cancel</Text></TouchableOpacity>
          </View></View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:'#F5F5F5'}, content:{padding:16},
  sec:{backgroundColor:'#FFF',borderRadius:12,padding:16,marginBottom:14},
  secT:{fontSize:17,fontWeight:'700',color:'#333',marginBottom:12},
  lbl:{fontSize:13,fontWeight:'600',color:'#444',marginBottom:5,marginTop:10},
  inp:{backgroundColor:'#F5F5F5',borderRadius:8,padding:12,fontSize:15,borderWidth:1,borderColor:'#E0E0E0'},
  ta:{height:65,textAlignVertical:'top'},
  row:{flexDirection:'row',gap:8}, f1:{flex:1},
  chipRow:{flexDirection:'row',gap:5},
  chip:{paddingHorizontal:12,paddingVertical:9,borderRadius:8,borderWidth:1,borderColor:'#E0E0E0',backgroundColor:'#F5F5F5'},
  chipOn:{backgroundColor:'#007AFF',borderColor:'#007AFF'},
  chipT:{fontSize:13,color:'#666'}, chipTOn:{color:'#FFF',fontWeight:'600'},
  calcRow:{flexDirection:'row',gap:10,marginTop:14},
  calcCard:{flex:1,backgroundColor:'#F0F7FF',borderRadius:10,padding:12,alignItems:'center'},
  calcL:{fontSize:11,fontWeight:'600',color:'#007AFF'}, calcV:{fontSize:18,fontWeight:'700',color:'#333',marginTop:2}, calcH:{fontSize:10,color:'#999'},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:4},
  gridItem:{flexDirection:'row',alignItems:'center',width:'48%',paddingVertical:7},
  cb:{width:22,height:22,borderRadius:5,justifyContent:'center',alignItems:'center',marginRight:8},
  cbRed:{backgroundColor:'#E53935'}, cbBlue:{backgroundColor:'#007AFF'}, cbGrey:{backgroundColor:'#D5D5D5'},
  cbLbl:{fontSize:14,color:'#333',fontWeight:'500'}, cbLblG:{color:'#AAA'},
  medRow:{flexDirection:'row',alignItems:'center',paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#F0F0F0'},
  medLbl:{fontSize:15,color:'#333',fontWeight:'500'},
  dateBtn:{flexDirection:'row',alignItems:'center',backgroundColor:'#F0F7FF',padding:10,borderRadius:8,marginLeft:30,marginBottom:6,gap:6},
  dateBtnT:{fontSize:13,color:'#007AFF',fontWeight:'500'},
  badge:{flexDirection:'row',alignItems:'center',backgroundColor:'#FFF0F0',paddingHorizontal:10,paddingVertical:5,borderRadius:8,marginBottom:6,gap:5},
  badgeT:{fontSize:12,color:'#FF6B6B',fontWeight:'600'},
  gfrCard:{flexDirection:'row',alignItems:'center',backgroundColor:'#F0F7FF',padding:10,borderRadius:8,marginTop:10,gap:6},
  gfrT:{fontSize:13,color:'#333'},
  echoSub:{marginLeft:30,marginBottom:6},
  efBtn:{flexDirection:'row',alignItems:'center',backgroundColor:'#F0F7FF',padding:10,borderRadius:8,gap:6,marginBottom:6},
  efBtnT:{fontSize:14,color:'#007AFF',fontWeight:'600'},
  mrRow:{flexDirection:'row',alignItems:'center',paddingVertical:8},
  submitBtn:{backgroundColor:'#007AFF',borderRadius:12,padding:16,alignItems:'center',marginVertical:20},
  submitBtnT:{color:'#FFF',fontSize:16,fontWeight:'600'},
  mo:{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'flex-end'},
  mc:{backgroundColor:'#FFF',borderTopLeftRadius:20,borderTopRightRadius:20,padding:20,maxHeight:'60%'},
  mt:{fontSize:18,fontWeight:'700',color:'#333',marginBottom:16,textAlign:'center'},
  dOpt:{paddingVertical:14,paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'#F0F0F0',borderRadius:8},
  dOptOn:{backgroundColor:'#007AFF'}, dOptT:{fontSize:16,color:'#333'},
  efOptT:{fontSize:20,fontWeight:'600',color:'#333',textAlign:'center'},
  mClose:{marginTop:12,padding:14,alignItems:'center',backgroundColor:'#F5F5F5',borderRadius:12},
  mCloseT:{fontSize:16,color:'#666',fontWeight:'600'},
});
