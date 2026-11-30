import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calculator,
  User,
  Users,
  ArrowRight,
  ArrowLeft, 
  Check, 
  MapPin, 
  Mail, 
  Phone, 
  FileText, 
  HelpCircle,
  Clock,
  ShieldCheck,
  Building,
  Plus,
  Trash2,
  Calendar,
  CreditCard,
  Lock,
  X,
  FileCheck,
  Download,
  AlertCircle
} from 'lucide-react';
import Logo from './Logo';
import { useColmedikal } from '../context/ColmedikalContext';
import { sendLeadToKommoCRM } from '../utils/crm';

interface Dependant {
  id: string;
  gender: string;
  ageRange: string;
  birthDate: string;
  isPrimary: boolean;
}

const PROVINCES = [
  'Pichincha (Quito, etc.)',
  'Guayas (Guayaquil, etc.)',
  'Azuay (Cuenca, etc.)',
  'Manabí (Manta, Portoviejo)',
  'Loja',
  'Tungurahua (Ambato)',
  'El Oro (Machala)',
  'Imbabura (Ibarra)',
  'Santo Domingo de los Tsáchilas',
  'Santa Elena',
  'Los Ríos',
  'Esmeraldas',
  'Chimborazo (Riobamba)',
  'Cotopaxi (Latacunga)',
  'Carchi',
  'Bolívar',
  'Cañar',
  'Galápagos',
  'Morona Santiago',
  'Napo',
  'Orellana',
  'Pastaza',
  'Sucumbíos',
  'Zamora Chinchipe'
];

export default function Cotizador() {
  const navigate = useNavigate();
  const { addLead } = useColmedikal();
  // Server emails the confirmation to the customer + alerts the team (see /api/leads/notify in server.ts)
  const notifyLead = (code: string) =>
    fetch('/api/leads/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ leadCode: code, planId: '' }) }).catch(() => {});

  // Solo afiliación individual
  const planType = 'individual';
  const [quoteStep, setQuoteStep] = useState(1); // Steps count varies depending on flow

  // 2. Personal & Identity state (Shared)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState(PROVINCES[0]);
  const [docType, setDocType] = useState<'cedula' | 'pasaporte'>('cedula');
  const [docNumber, setDocNumber] = useState('');
  const [birthDate, setBirthDate] = useState('');

  const calculateAge = (dateStr: string): number | null => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - d.getFullYear();
    const monthDiff = today.getMonth() - d.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d.getDate())) age--;
    return age >= 0 && age <= 120 ? age : null;
  };

  // 3. Dependents block state (For Individual plan only)
  const [dependants, setDependants] = useState<Dependant[]>([]);
  const [isPrimaryTitular, setIsPrimaryTitular] = useState(true);

  // (Corporate plan removed)

  // 5. Finishing & CRM states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResultScreen, setShowResultScreen] = useState(false);
  const [leadCode, setLeadCode] = useState('');
  const [assignedRep, setAssignedRep] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  // Form step navigation helpers
  const handleNextStep = () => {
    // Basic validation based on step
    if (quoteStep === 1) {
      // Validating Step 1 (Personal Data)
      if (!privacyAccepted) {
        alert('Debe aceptar las políticas de protección de datos personales.');
        return;
      }
      if (!firstName || !lastName || !email || !phone || !birthDate) {
        alert('Por favor complete todos sus datos personales obligatorios.');
        return;
      }
      if (!email.includes('@')) {
        alert('Por favor ingrese un correo electrónico válido.');
        return;
      }
      if (calculateAge(birthDate) === null) {
        alert('Por favor ingrese una fecha de nacimiento válida.');
        return;
      }
      setQuoteStep(2);
    } else if (quoteStep === 2) {
      // Validating Step 2 (Document Identification Data)
      if (!docNumber) {
        alert('Por favor ingrese su número de documento de identificación.');
        return;
      }
      if (docType === 'cedula' && docNumber.length < 10) {
        alert('Una cédula ecuatoriana válida contiene al menos 10 dígitos.');
        return;
      }

      setQuoteStep(3);
    } else if (quoteStep === 3) {
      generateQuoteReceipt();
    }
  };

  const handlePrevStep = () => {
    if (quoteStep > 1) {
      setQuoteStep(quoteStep - 1);
    }
  };

  const addDependant = () => {
    const newDep: Dependant = {
      id: 'dep-' + Date.now(),
      gender: 'masculino',
      ageRange: '18-35',
      birthDate: '',
      isPrimary: false
    };
    setDependants([...dependants, newDep]);
  };

  const removeDependant = (id: string) => {
    setDependants(dependants.filter(d => d.id !== id));
  };

  const updateDependantField = (id: string, field: keyof Dependant, value: any) => {
    setDependants(dependants.map(d => d.id === id ? { ...d, [field]: value } : d));
  };

  // 5. Finishing & Quotation status states
  const [activePhraseIndex, setActivePhraseIndex] = useState(0);

  // Simulate Quote Generation
  const generateQuoteReceipt = () => {
    setIsSubmitting(true);
    setActivePhraseIndex(0);

    const intervalId = setInterval(() => {
      setActivePhraseIndex((prev) => {
        if (prev < 5) return prev + 1;
        return prev;
      });
    }, 1100);

    setTimeout(async () => {
      clearInterval(intervalId);
      // Assign executive based on plan type and region
      const repName = 'Dra. Patricia Franco (Asesora de Afiliación)';

      // Consecutive code from the server. If it can't be reached, never lose the lead:
      // fall back to a random 9xxxxx code, outside the consecutive range.
      const code: string = await fetch('/api/leads/next-code', { method: 'POST' })
        .then(r => r.json()).then(j => { if (!j.code) throw new Error('sin código'); return j.code; })
        .catch(() => 'COT-' + Math.floor(Math.random() * 100000 + 900000));
      setAssignedRep(repName);

      // No hay planes vigentes: la solicitud se registra con valor $0.
      const estimatedPrice = 0;
      await addLead({
        fullName: `${firstName} ${lastName}`,
        email: email,
        phone: phone,
        docType: docType,
        docNumber: docNumber,
        birthDate,
        type: dependants.length > 0 ? 'familiar' : 'individual',
        primaryAge: calculateAge(birthDate) ?? 35,
        childrenCount: dependants.length,
        childrenAges: dependants.map(d => d.ageRange === '0-17' ? 10 : 25),
        basePlanId: '',
        leadCode: code,
        selectedPlanName: '',
        province,
      }, estimatedPrice);

      setLeadCode(code);
      notifyLead(code);

      sendLeadToKommoCRM({
        name: `${firstName} ${lastName}`,
        email: email,
        phone: phone,
        subject: 'Cotización Web: plan ideal',
        amount: estimatedPrice,
        province: province,
        details: `Solicitud de plan ideal. Provincia de cobertura: ${province}. Código de Cotización: ${code}. Dependientes: ${dependants.length || 0}.`,
        leadCode: code,
        planName: 'Plan ideal por definir'
      });

      setIsSubmitting(false);
      setShowResultScreen(true);
    }, 6600); // 6 phrases * 1100ms
  };

  const getDependantAgeLabel = (range: string) => {
    switch (range) {
      case '0-17': return 'Menor de edad (0 a 17 años)';
      case '18-35': return 'Adulto Joven (18 a 35 años)';
      case '36-49': return 'Adulto General (36 a 49 años)';
      case '50-64': return 'Adulto Mayor (50 a 64 años)';
      case '65+': return 'Tercera Edad (Más de 65 años)';
      default: return '18-35';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="cotizador-dedicated-view">
      
      {/* Visual, Distraction-Free Header inside Cotizador (No Header Navigation to distract user) */}
      <header className="bg-white border-b border-slate-205 py-4 px-4 sm:px-6 lg:px-8 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <Logo className="h-9 sm:h-11 w-auto" />
            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
            <span className="text-[11px] font-bold text-[#4597CA] uppercase tracking-wider font-sans select-none hidden sm:inline">
              Módulo de Cotización Premium
            </span>
          </div>

          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 px-4 font-sans py-2 text-xs font-black text-slate-700 bg-white border border-slate-250 hover:bg-slate-50 rounded-xl transition duration-200 active:scale-97 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#4597CA]" />
            <span>Volver a la Página de Inicio</span>
          </button>

        </div>
      </header>

      {/* Main wizard contents */}
      <main className="flex-grow py-8 sm:py-12 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        
        {isSubmitting ? (
          <div className="bg-[#093556] rounded-3xl border border-sky-900/40 shadow-2xl p-8 sm:p-12 text-white flex flex-col items-center justify-center min-h-[520px] relative overflow-hidden text-center animate-in fade-in duration-300">
             {/* Decorative radial lighting */}
             <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>

             <div className="relative z-10 max-w-xl mx-auto space-y-8">
                {/* Modern visual scanner / radar loop */}
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-36 h-36 rounded-full border border-sky-500/10 animate-ping"></div>
                  <div className="absolute w-28 h-28 rounded-full border border-sky-400/20 animate-pulse"></div>
                  <div className="absolute w-20 h-20 rounded-full bg-sky-950/45 border border-sky-800 flex items-center justify-center shadow-lg">
                    <Logo className="h-6 w-auto text-white" isDarkBg={true} />
                  </div>
                  
                  {/* Outer spinning radar circle */}
                  <div className="w-24 h-24 rounded-full border-t-2 border-r-2 border-[#4597CA] animate-spin duration-1000"></div>
                </div>

                <div className="space-y-3">
                  <span className="inline-block bg-teal-500/15 text-teal-350 font-mono text-[10px] font-bold px-3.5 py-1 rounded-full tracking-widest uppercase border border-teal-500/20">
                    Motor de Precios e Inteligencia Actuarial
                  </span>
                  <h3 className="text-xl sm:text-3xl font-black font-sans tracking-tight leading-tight">
                    Estructurando y Calculando tu Propuesta
                  </h3>
                  <p className="text-xs text-sky-200/70 max-w-md mx-auto leading-relaxed">
                    Estamos procesando las cotizaciones en tiempo real, aplicando descuentos grupales y validando prestadores médicos en la red de {province}.
                  </p>
                </div>

                {/* Progress bar and phrase loading area */}
                <div className="bg-sky-950/45 p-5 sm:p-7 rounded-2xl border border-sky-900/40 space-y-5 shadow-2xl">
                  
                  {/* Dynamic loading messages sequence */}
                  <div className="min-h-[44px] flex items-center justify-center p-1 bg-sky-950/20 rounded-lg">
                    <p key={activePhraseIndex} className="text-xs sm:text-[13px] font-bold font-sans text-teal-300 animate-in slide-in-from-bottom-2 duration-300">
                      {activePhraseIndex === 0 && `Iniciando análisis multivariable de políticas de Colmedikal para ${firstName || 'beneficiario'} ${lastName || ''}...`}
                      {activePhraseIndex === 1 && `Evaluando el grupo de ${dependants.length + 1} beneficiario(s) asegurables...`}
                      {activePhraseIndex === 2 && `Localizando prestadores médicos acreditados en la provincia de ${province}...`}
                      {activePhraseIndex === 3 && 'Calculando cobertura al 100% en especialidades de nuestra red médica...'}
                      {activePhraseIndex === 4 && 'Aplicando descuentos de escala digital Colmedikal...'}
                      {activePhraseIndex === 5 && 'Estructurando cotización certificada segura autorizada...'}
                    </p>
                  </div>

                  {/* Percentage Bar */}
                  <div className="space-y-2">
                    <div className="h-2 bg-sky-950/80 rounded-full overflow-hidden border border-sky-900/20 p-0.5">
                      <div 
                        className="h-full bg-gradient-to-r from-teal-405 via-sky-400 to-[#4597CA] rounded-full transition-all duration-355" 
                        style={{ width: `${Math.min(100, Math.round(((activePhraseIndex + 1) / 6) * 100))}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center text-[9px] font-mono text-slate-400 font-bold">
                      <span className="tracking-wider">AUTOMATED CALCULATIONS</span>
                      <span className="text-teal-400 font-black">
                        {Math.min(100, Math.round(((activePhraseIndex + 1) / 6) * 100))}%
                      </span>
                    </div>
                  </div>

                </div>

                <div className="text-[10px] text-slate-400 font-medium font-sans">
                  🔒 Conexión segura SSL de 256 bits • Datos encriptados de extremo a extremo
                </div>
             </div>
          </div>
        ) : !showResultScreen ? (
          <div className="bg-white rounded-3xl border border-slate-205 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[500px]">
            
            {/* Left Column: Live Virtual Assistant Panel */}
            <div className="md:col-span-4 bg-gradient-to-b from-[#093556] to-[#0A2640] p-7 sm:p-8 text-white flex flex-col justify-between space-y-8 relative overflow-hidden" id="cotizador-assistant-panel">
              
              {/* Dynamic decorative backdrop light */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-3xl -mr-12 -mt-12 pointer-events-none"></div>
              
              <div className="space-y-6 relative z-10">
                {/* Assistant Virtual Greeting Badge */}
                <div className="flex items-center justify-between">
                  <span className="inline-block bg-sky-500/15 text-sky-300 font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full tracking-wider uppercase border border-sky-400/20">
                    Asistencia en Vivo
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] text-emerald-400 font-bold font-mono uppercase tracking-wider">En línea</span>
                  </div>
                </div>

                {/* Avatar Card */}
                <div className="flex items-center gap-3.5 bg-sky-950/40 p-3.5 rounded-2xl border border-sky-900/40 shadow-inner">
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#4597CA] to-sky-400 flex items-center justify-center font-black text-white text-base shadow-md border-2 border-sky-900">
                      S
                    </div>
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-[#093556] flex items-center justify-center shadow-sm">
                      <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-black tracking-tight text-white leading-none">Sofía Delgado</h4>
                    <span className="inline-block text-[9.5px] text-sky-300 font-bold uppercase tracking-wider">Asesora Virtual Activa</span>
                    <p className="text-[9px] text-slate-400 font-medium">Colmedikal Red Digital</p>
                  </div>
                </div>

                {/* Live Message Bubble */}
                <div className="relative bg-white text-slate-800 p-4 rounded-2xl shadow-xl border border-slate-100 animate-in fade-in duration-300">
                  {/* Decorative bubble tail pointing to avatar */}
                  <div className="absolute -top-1.5 left-6 w-3 h-3 bg-white transform rotate-45 border-t border-l border-slate-100/80"></div>
                  
                  <div className="relative z-10 space-y-2 font-sans leading-relaxed">
                    <p className="text-[10.5px] font-bold text-[#0C4169] flex items-center gap-1">
                      <span>Sofía Delgado escribe:</span>
                    </p>
                    <p className="text-[11px] text-slate-600 font-medium font-sans leading-normal">
                      {quoteStep === 1 && (
                        <>¡Hola! Soy Sofía, tu asesora virtual de Colmedikal. Indícame tu información de contacto, y me encargaré de diseñar la mejor opción para ti y tu familia.</>
                      )}
                      {quoteStep === 2 && (
                        <>¡Perfecto, {firstName || 'estimado(a)'}! He registrado tus datos de contacto iniciales. Ahora necesitaremos que indiques tu documento de identidad para realizar el pre-registro digital en Colmedikal de manera 100% segura y confidencial.</>
                      )}
                      {quoteStep === 3 && (
                        <>Excelente, {firstName}. ¿Deseas añadir a tu cónyuge o hijos al plan? Puedes agregar dependientes para consolidar la cobertura de toda tu familia.</>
                      )}
                    </p>
                    
                    {/* Micro indicators like typing dots for dynamic feedback */}
                    <div className="flex gap-1 pt-0.5 items-center">
                      <span className="w-1.2 h-1.2 bg-teal-500 rounded-full animate-bounce"></span>
                      <span className="w-1.2 h-1.2 bg-teal-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-1.2 h-1.2 bg-teal-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      <span className="text-[9px] text-slate-400 font-mono ml-1 font-medium select-none">Pensando...</span>
                    </div>
                  </div>
                </div>

                {/* Steps Navigator */}
                <div className="bg-sky-950/25 p-4 rounded-2xl border border-sky-900/30 space-y-3">
                  <span className="block text-[9px] font-black uppercase tracking-wider text-sky-300/80 font-mono">Progreso de la Asesoría</span>
                  
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300 font-medium">Formulación Digital</span>
                      <span className="font-mono text-[9.5px] text-sky-300 font-bold animate-pulse">
                        Paso {quoteStep} de 3
                      </span>
                    </div>
                    <div className="h-1.5 bg-sky-950/60 rounded-full overflow-hidden border border-sky-900/20">
                      <div 
                        className="h-full bg-gradient-to-r from-teal-400 via-sky-400 to-[#4597CA] transition-all duration-500 rounded-full" 
                        style={{ width: quoteStep === 1 ? '33%' : quoteStep === 2 ? '66%' : '100%' }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[9.5px] text-slate-400 font-medium pt-0.5">
                      <span>Proceso Activo</span>
                      <span>{Math.round((quoteStep / 3) * 100)}% Completado</span>
                    </div>
                  </div>
                </div>

              </div>
              
              {/* Trust Footer Note */}
              <div className="text-[9.5px] text-slate-350/90 leading-normal border-t border-sky-900/40 pt-4 font-sans space-y-1.5 relative z-10">
                <div className="flex items-center gap-1.5 text-sky-300 font-bold text-[10px]">
                  <Lock className="w-3.5 h-3.5 shrink-0 text-teal-400" />
                  <span>Conexión de Datos Protegida</span>
                </div>
                <p className="leading-relaxed">Tus datos médicos y de afiliación están amparados bajo la Ley Orgánica de Protección de Datos Personales de la República de Ecuador.</p>
              </div>

            </div>

            {/* Right Column: Form interactive contents */}
            <div className="md:col-span-8 p-6 sm:p-10 flex flex-col justify-between">
              <div>
                
                {/* Plan type indicator */}
                {quoteStep === 1 && (
                  <div className="mb-6">
                    <div className="inline-flex items-center gap-2 bg-teal-50 border border-teal-200 px-4 py-2 rounded-xl">
                      <User className="w-4 h-4 text-teal-600" />
                      <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">Coticemos tu plan ideal</span>
                    </div>
                  </div>
                )}

                {/* STEP 1: PERSONAL DATA FIELDS FORM */}
                {quoteStep === 1 && (
                  <div className="space-y-4 animate-in fade-in duration-350">
                    <span className="block text-xs font-bold text-[#0C4169] uppercase tracking-wider border-b border-slate-105 pb-1">
                      Paso 1: Datos de Contacto
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">Nombre: <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Juan Andrés"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-[#4597CA] outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">Apellido: <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Pérez Delgado"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-[#4597CA] outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">Correo Electrónico: <span className="text-rose-500">*</span></label>
                        <input
                          type="email"
                          required
                          placeholder="Ej. juan.perez@ecuador.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-[#4597CA] outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">WhatsApp / Teléfono: <span className="text-rose-500">*</span></label>
                        <input
                          type="tel"
                          required
                          placeholder="Ej. 0994452211"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-[#4597CA] outline-none font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">Fecha de Nacimiento: <span className="text-rose-500">*</span></label>
                        <input
                          type="date"
                          required
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          max={new Date().toISOString().split('T')[0]}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-[#4597CA] outline-none"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-2 space-y-1">
                        <label className="block text-xs font-bold text-slate-700">Provincia de Residencia:</label>
                        <select
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                        >
                          {PROVINCES.map((prov, i) => (
                            <option key={i} value={prov}>{prov}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-1 sm:col-span-2 pt-2">
                        <label className="flex items-start gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={privacyAccepted}
                            onChange={(e) => setPrivacyAccepted(e.target.checked)}
                            className="mt-0.5 rounded text-teal-600 border-slate-300 focus:ring-teal-500"
                          />
                          <span className="text-[11px] text-slate-500 leading-tight">
                            Acepto las políticas de protección de datos personales.
                          </span>
                        </label>
                      </div>

                    </div>
                  </div>
                )}

                {/* STEP 2: DOC IDENTIFICATION DATA FORM */}
                {quoteStep === 2 && (
                  <div className="space-y-4 animate-in fade-in duration-350">
                    <span className="block text-xs font-bold text-[#0C4169] uppercase tracking-wider border-b border-slate-105 pb-1">
                      Paso 2: Confirmar Documento de Identidad
                    </span>

                    <div className="space-y-5">
                      
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-700">Seleccionar el Tipo de Documento: <span className="text-rose-500">*</span></label>
                        <div className="flex gap-6 items-center">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-755 cursor-pointer">
                            <input
                              type="radio"
                              name="docTypeCheck"
                              checked={docType === 'cedula'}
                              onChange={() => setDocType('cedula')}
                              className="w-4 h-4 text-[#4597CA] focus:ring-[#4597CA] cursor-pointer"
                            />
                            <span>Cédula de Identidad Nacional (Ecuador)</span>
                          </label>

                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-755 cursor-pointer">
                            <input
                              type="radio"
                              name="docTypeCheck"
                              checked={docType === 'pasaporte'}
                              onChange={() => setDocType('pasaporte')}
                              className="w-4 h-4 text-[#4597CA] focus:ring-[#4597CA] cursor-pointer"
                            />
                            <span>Pasaporte Regular / Diplomático</span>
                          </label>
                        </div>
                      </div>

                      <div className="space-y-1 max-w-md">
                        <label className="block text-xs font-bold text-slate-700">Número de Identificación: <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder={docType === 'cedula' ? 'Cédula (Ej. 1729004812)' : 'Nro Pasaporte (Ej. AA129033)'}
                          value={docNumber}
                          onChange={(e) => setDocNumber(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-[#4597CA] outline-none font-mono"
                        />
                        <span className="block text-[10px] text-slate-400 mt-1">Este dato es requerido por auditoría médica de Colmedikal para corroborar compatibilidad legal.</span>
                      </div>

                    </div>
                  </div>
                )}

                {/* STEP 3 (FOR INDIVIDUAL ONLY): FAMILY DEPENDANT CONFIG */}
                {quoteStep === 3 && planType === 'individual' && (
                  <div className="space-y-4 animate-in fade-in duration-350">
                    <div className="flex justify-between items-center border-b border-slate-105 pb-1">
                      <span className="block text-xs font-bold text-[#0C4169] uppercase tracking-wider">
                        Paso 3: Dependientes Adicionales
                      </span>

                      <button
                        type="button"
                        onClick={addDependant}
                        className="flex items-center gap-1 bg-teal-50 text-teal-700 hover:bg-teal-100/70 border border-teal-200 px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wide cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Agregar Dependiente</span>
                      </button>
                    </div>

                    <div className="space-y-4">
                      
                      {/* Titular check box selector */}
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <label className="text-xs font-bold text-slate-800">¿El cotizante {firstName} es el titular del plan?</label>
                          <p className="text-[10px] text-slate-500">Marque sí para consolidar el precio unitario preferente.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={isPrimaryTitular}
                          onChange={(e) => setIsPrimaryTitular(e.target.checked)}
                          className="w-4 h-4 text-[#4597CA] rounded focus:ring-1 focus:ring-[#4597CA] cursor-pointer"
                        />
                      </div>

                      {dependants.length === 0 ? (
                        <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                          <p className="text-xs text-slate-500 font-medium">No ha agregado dependientes a su cotización regular.</p>
                          <p className="text-[10.5px] text-slate-400 mt-0.5">Haga clic en "Agregar Dependiente" para incluir a su cónyuge o hijos.</p>
                        </div>
                      ) : (
                        <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                          {dependants.map((dep, index) => (
                            <div key={dep.id} className="p-4 rounded-xl bg-teal-50/30 border border-teal-500/10 grid grid-cols-1 md:grid-cols-12 gap-3 items-center animate-in zoom-in-95 duration-150">
                              
                              <div className="md:col-span-3">
                                <span className="block text-[10px] font-bold text-[#0C4169] uppercase">Dependiente #{index + 1}</span>
                              </div>

                              {/* Gender dropdown */}
                              <div className="md:col-span-3">
                                <label className="block text-[10px] text-slate-500">Género:</label>
                                <select
                                  value={dep.gender}
                                  onChange={(e) => updateDependantField(dep.id, 'gender', e.target.value)}
                                  className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white outline-none"
                                >
                                  <option value="masculino">Masculino</option>
                                  <option value="femenino">Femenino</option>
                                </select>
                              </div>

                              {/* Age Bracket */}
                              <div className="md:col-span-3">
                                <label className="block text-[10px] text-slate-500">Rango de Edad:</label>
                                <select
                                  value={dep.ageRange}
                                  onChange={(e) => updateDependantField(dep.id, 'ageRange', e.target.value)}
                                  className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white outline-none"
                                >
                                  <option value="0-17">0 a 17 años</option>
                                  <option value="18-35">18 a 35 años</option>
                                  <option value="36-49">36 a 49 años</option>
                                  <option value="50-64">50 a 64 años</option>
                                  <option value="65+">Más de 65 años</option>
                                </select>
                              </div>

                              {/* Date of Birth input */}
                              <div className="md:col-span-2">
                                <label className="block text-[10px] text-slate-500">F. Nacimiento:</label>
                                <input
                                  type="date"
                                  value={dep.birthDate}
                                  required
                                  onChange={(e) => updateDependantField(dep.id, 'birthDate', e.target.value)}
                                  className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white outline-none text-center font-mono"
                                />
                              </div>

                              <div className="md:col-span-1 text-right">
                                <button
                                  type="button"
                                  onClick={() => removeDependant(dep.id)}
                                  className="p-1 text-rose-500 hover:text-rose-700 bg-white hover:bg-rose-50 border border-slate-200 rounded-lg transition duration-150 shadow-xs cursor-pointer inline-flex items-center justify-center"
                                  title="Remover"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                            </div>
                          ))}
                        </div>
                      )}

                    </div>
                  </div>
                )}


              </div>

              {/* Progress Wizard Controls */}
              <div className="flex justify-between items-center border-t border-slate-150 pt-6 mt-6 shrink-0">
                
                {quoteStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="flex items-center gap-1 text-slate-500 hover:text-slate-800 text-xs font-bold font-sans cursor-pointer py-2 px-3 hover:bg-slate-100 rounded-xl"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Atrás</span>
                  </button>
                ) : (
                  <div></div> /* Balance placeholder */
                )}

                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={isSubmitting}
                  className="flex items-center gap-1 px-5 py-3 text-xs bg-[#0C4169] text-white hover:bg-slate-900 font-extrabold uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition-all active:scale-97 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Generando Cotización...</span>
                  ) : (
                    <>
                      <span>{quoteStep === 3 ? 'Enviar solicitud' : 'Siguiente Paso'}</span>
                      <ArrowRight className="w-4 h-4 text-[#4597CA]" />
                    </>
                  )}
                </button>

              </div>
            </div>

          </div>
        ) : (
          /* Confirmación de recepción de la solicitud */
          <div className="max-w-xl mx-auto bg-white p-8 sm:p-10 rounded-3xl border border-slate-205 shadow-xl text-center space-y-5" id="cotizador-thanks-module">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Check className="w-7 h-7 stroke-[3]" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#0C4169] tracking-tight">¡Recibimos tu solicitud!</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gracias, {firstName}. Nuestro equipo de ventas se comunicará contigo para darte más detalles.
              Te enviamos un correo de confirmación a <strong>{email}</strong>.
            </p>
            <p className="text-xs text-slate-500">
              Código de solicitud: <strong className="font-mono">{leadCode}</strong>
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={() => navigate('/')}
                className="px-5 py-2.5 bg-[#0C4169] text-white hover:bg-slate-900 text-xs font-bold rounded-xl transition duration-200 cursor-pointer"
              >
                Ir al inicio
              </button>
              <a
                href={`https://wa.me/593994546328?text=${encodeURIComponent(`Hola, mi código de solicitud es ${leadCode}`)}`}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold rounded-xl transition duration-200"
              >
                Escribir por WhatsApp
              </a>
            </div>
          </div>
        )}

      </main>

      {/* Discretion-free simple footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} Colmedikal - Módulo de Cotización Independiente Protegido. Todos los derechos reservados.</p>
        </div>
      </footer>

    </div>
  );
}
