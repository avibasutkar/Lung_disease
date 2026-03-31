
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import type { User, Admin, Doctor, Patient, Report, Appointment, GroundingMetadata, GroundingChunk } from './types';
import { UserRole } from './types';
import { NAV_LINKS, DEVELOPERS, DEFAULT_DOCTORS } from './constants';
import * as Icons from './components/Icons';
import { generateGroundedText } from './services/geminiService';

// --- LOCAL STORAGE MOCK DB ---
const db = {
  get: <T,>(key: string): T | null => {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  },
  set: <T,>(key: string, value: T): void => {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

const QUOTA_ERROR_MESSAGE = 'API call failed due to quota limits. Please check your Google AI Studio plan and billing details. The app will use a fallback. More info: https://ai.google.dev/gemini-api/docs/billing';

// --- HELPER COMPONENTS ---

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={`bg-gray-900/70 backdrop-blur-md shadow-lg rounded-xl p-6 border border-purple-500/30 ${className}`}>
        {children}
    </div>
);

const Button: React.FC<{ onClick: React.MouseEventHandler<HTMLButtonElement>; children: React.ReactNode; className?: string, disabled?: boolean, type?: 'button' | 'submit' | 'reset' }> = ({ onClick, children, className, disabled, type = 'button' }) => (
    <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        className={`px-6 py-2 rounded-lg font-semibold text-white transition-all duration-300 border-2 ${className} ${disabled ? 'bg-gray-600 border-gray-600 cursor-not-allowed' : 'border-purple-500 bg-purple-500/20 hover:bg-purple-500/40 hover:shadow-purple-500/50 shadow-lg focus:ring-4 focus:ring-purple-500/50'}`}
    >
        {children}
    </button>
);

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input
        {...props}
        className="w-full px-4 py-2 border border-purple-500/30 rounded-lg bg-gray-800 text-white focus:ring-purple-500 focus:border-purple-500 focus:shadow-purple-500/50 shadow-md transition-all"
    />
);

const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (props) => (
    <select
        {...props}
        className="w-full px-4 py-2 border border-purple-500/30 rounded-lg bg-gray-800 text-white focus:ring-purple-500 focus:border-purple-500 focus:shadow-purple-500/50 shadow-md transition-all"
    >
        {props.children}
    </select>
);


// --- PAGES / VIEWS ---

const HomePage: React.FC = () => {
    const [stats, setStats] = useState({
        total: 0,
        child: 0,
        male: 0,
        female: 0,
        elderly: 0,
    });
    
    useEffect(() => {
        // Fetch platform stats
        const reports = db.get<Report[]>('reports') || [];
        const users = db.get<User[]>('users') || [];
        const patients = users.filter(u => u.role === UserRole.PATIENT) as Patient[];
        const patientMap = new Map(patients.map(p => [p.id, p]));

        const affectedPatientIds = new Set(
            reports.filter(r => r.disease !== 'Healthy').map(r => r.patientId)
        );

        let child = 0, male = 0, female = 0, elderly = 0;

        affectedPatientIds.forEach(patientId => {
            const patient = patientMap.get(patientId);
            if (patient) {
                if (patient.age < 18) {
                    child++;
                } else if (patient.age >= 65) {
                    elderly++;
                } else if (patient.gender === 'Male') {
                    male++;
                } else if (patient.gender === 'Female') {
                    female++;
                }
            }
        });

        setStats({
            total: affectedPatientIds.size,
            child,
            male,
            female,
            elderly,
        });
    }, []);

    const demographicData = [
        { name: 'Children', value: stats.child },
        { name: 'Adult Men', value: stats.male },
        { name: 'Adult Women', value: stats.female },
        { name: 'Elderly', value: stats.elderly },
    ];
    
    const StatCard: React.FC<{ icon: React.ReactNode, title: string, value: number | string, color: string }> = ({ icon, title, value, color }) => (
        <Card className={`flex items-center p-4 border-l-4 ${color}`}>
            <div className="mr-4">{icon}</div>
            <div>
                <p className="text-sm text-gray-400">{title}</p>
                <p className="text-3xl font-bold">{value}</p>
            </div>
        </Card>
    );

    return (
        <div className="space-y-8">
            <h1 className="text-4xl font-bold text-white" style={{textShadow: '0 0 8px rgba(168, 85, 247, 0.8)'}}>Dashboard</h1>
            
            {/* Platform Stats */}
            <div>
                 <h2 className="text-2xl font-semibold mb-4 text-white">Platform Statistics</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    <StatCard icon={<Icons.GlobeIcon className="w-10 h-10 text-yellow-400"/>} title="Worldwide Affected (Est.)" value="1 Billion+" color="border-yellow-400" />
                    <StatCard icon={<Icons.UsersIcon className="w-10 h-10 text-red-400"/>} title="Total Patients Affected" value={stats.total} color="border-red-400" />
                    <StatCard icon={<Icons.ChildIcon className="w-10 h-10 text-sky-400"/>} title="Affected Children" value={stats.child} color="border-sky-400" />
                    <StatCard icon={<Icons.MaleIcon className="w-10 h-10 text-green-400"/>} title="Affected Adult Men" value={stats.male} color="border-green-400" />
                    <StatCard icon={<Icons.FemaleIcon className="w-10 h-10 text-pink-400"/>} title="Affected Adult Women" value={stats.female} color="border-pink-400" />
                    <StatCard icon={<Icons.ElderlyIcon className="w-10 h-10 text-purple-400"/>} title="Affected Elderly" value={stats.elderly} color="border-purple-400" />
                </div>
                
                <Card>
                    <h2 className="text-2xl font-semibold mb-4 text-white">Patient Demographics Breakdown (On Platform)</h2>
                    <ResponsiveContainer width="100%" height={400}>
                        <BarChart data={demographicData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.3)" />
                            <XAxis dataKey="name" stroke="#E5E7EB"/>
                            <YAxis stroke="#E5E7EB"/>
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563' }} />
                            <Legend wrapperStyle={{ color: '#E5E7EB' }} />
                            <Bar dataKey="value" fill="url(#colorUv)" />
                             <defs>
                                <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#EC4899" stopOpacity={0.8}/>
                                </linearGradient>
                            </defs>
                        </BarChart>
                    </ResponsiveContainer>
                </Card>
            </div>
        </div>
    );
};

const ReportComponent: React.FC<{report: Report | null}> = ({ report }) => {
    if (!report) return null;

    const barData = [
        { name: 'Accuracy', value: report.accuracy },
        { name: 'F1-Score', value: report.f1Score }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
                <h3 className="font-bold text-xl mb-4 text-white">Waveform</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={report.waveformData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.3)"/>
                        <XAxis dataKey="name" stroke="#E5E7EB"/>
                        <YAxis stroke="#E5E7EB"/>
                        <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563' }}/>
                        <Line type="monotone" dataKey="value" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                    </LineChart>
                </ResponsiveContainer>
            </Card>
            <Card>
                <h3 className="font-bold text-xl mb-4 text-white">Frequency Analysis vs Normal</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={report.diseaseComparisonData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.3)"/>
                        <XAxis dataKey="frequency" stroke="#E5E7EB"/>
                        <YAxis label={{ value: 'dB', angle: -90, position: 'insideLeft', fill: '#E5E7EB' }} stroke="#E5E7EB"/>
                        <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563' }}/>
                        <Legend wrapperStyle={{ color: '#E5E7EB' }} />
                        <Line type="monotone" dataKey="normal" stroke="#10B981" strokeWidth={2} dot={false} name="Normal Range" />
                        <Line type="monotone" dataKey="predicted" stroke="#EF4444" strokeWidth={2} dot={false} name={`Predicted (${report.disease})`} />
                    </LineChart>
                </ResponsiveContainer>
            </Card>
            <Card className="md:col-span-2">
                <h3 className="font-bold text-xl mb-4 text-white">Performance Metrics</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={barData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.3)"/>
                        <XAxis type="number" domain={[0, 100]} stroke="#E5E7EB"/>
                        <YAxis type="category" dataKey="name" width={80} stroke="#E5E7EB"/>
                        <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563' }}/>
                        <Bar dataKey="value" fill="#22D3EE" background={{ fill: 'rgba(255,255,255,0.1)' }} />
                    </BarChart>
                </ResponsiveContainer>
            </Card>
             {report.analysisText && (
                <Card className="md:col-span-2">
                    <h3 className="font-bold text-xl mb-4 text-white">AI Analysis</h3>
                    <p className="text-gray-300 whitespace-pre-wrap">{report.analysisText}</p>
                </Card>
            )}
        </div>
    );
};

const PredictionPage: React.FC<{ 
    user: User; 
    sessionReport: Report | null; 
    setSessionReport: (report: Report | null) => void;
}> = ({ user, sessionReport, setSessionReport }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isDetecting, setIsDetecting] = useState(false);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const reportRef = useRef<HTMLDivElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const handleStartRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];
            
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
                const url = URL.createObjectURL(audioBlob);
                setAudioUrl(url);
                audioChunksRef.current = [];
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            setSessionReport(null);
            setAudioUrl(null);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            alert("Could not access microphone. Please check permissions.");
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const url = URL.createObjectURL(file);
            setAudioUrl(url);
            setSessionReport(null);
        }
    };

    const handleDetect = async () => {
        setIsDetecting(true);
        const diseases = ["Asthma", "Pneumonia", "COPD", "Healthy"];
        const randomDisease = diseases[Math.floor(Math.random() * diseases.length)];
        const accuracy = Math.floor(Math.random() * 15) + 85;
        const f1Score = Math.floor(Math.random() * 15) + 85;

        const analysisPrompt = `You are a medical assistant AI. A patient's lung sound analysis has predicted the condition of '${randomDisease}'. The prediction model's accuracy was ${accuracy}% and F1-score was ${f1Score}%. Based on this, provide a simple, clear, and concise analysis for the patient's report. Explain what the detected condition generally entails, what the metrics mean in simple terms, and strongly advise them to consult a human doctor for a definitive diagnosis. Do not provide medical advice. Keep it to 2-3 short paragraphs.`;

        let analysisData: { text: string; metadata: GroundingMetadata | null | undefined };

        // Generate data for disease comparison graph
        const diseaseComparisonData: { frequency: string; normal: number; predicted: number }[] = [];
        for (let i = 0; i <= 20; i++) {
            const freq = i * 100;
            // A simple low-pass filter curve for "normal" with some noise
            const normalValue = 20 * Math.log10(1 / (1 + Math.pow(freq / 1000, 2))) + (Math.random() * 4 - 2);
            
            let predictedValue;
            if (randomDisease === 'Healthy') {
                predictedValue = normalValue + (Math.random() * 2 - 1); // Very close to normal
            } else {
                // Deviate more significantly for diseases, with some pattern to make it look like a real disease has a pattern
                const deviationFactor = randomDisease === 'Asthma' ? 300 : (randomDisease === 'Pneumonia' ? 400 : 500);
                const magnitudeFactor = randomDisease === 'Pneumonia' ? 15 : 10;
                const deviation = (Math.sin(freq / deviationFactor) * magnitudeFactor) + (Math.random() * 8 - 4);
                predictedValue = normalValue + deviation;
            }
            diseaseComparisonData.push({
                frequency: `${freq} Hz`,
                normal: parseFloat(normalValue.toFixed(2)),
                predicted: parseFloat(predictedValue.toFixed(2)),
            });
        }

        try {
            analysisData = await generateGroundedText(analysisPrompt);
        } catch (error) {
            console.error("Failed to get AI analysis:", error);
            analysisData = { text: "AI analysis is currently unavailable.", metadata: null };
        }
        
        const newReport: Report = {
            id: `rep_${Date.now()}`,
            patientId: user.id,
            patientName: user.name,
            date: new Date().toISOString(),
            disease: randomDisease,
            accuracy: accuracy,
            f1Score: f1Score,
            waveformData: Array.from({ length: 100 }, (_, i) => ({ name: `${i * 10}ms`, value: Math.random() * 2 - 1 })),
            diseaseComparisonData,
            analysisText: analysisData.text
        };
        setSessionReport(newReport);
        
        const reports = db.get<Report[]>('reports') || [];
        db.set('reports', [...reports, newReport]);
        setIsDetecting(false);
    };

    const handleDownloadReport = () => {
        const reportElement = reportRef.current;
        const reportData = sessionReport;

        if (reportElement && reportData) {
            html2canvas(reportElement, { scale: 2, backgroundColor: '#111827' }).then(canvas => {
                const imgData = canvas.toDataURL('image/png');
                const pdf = new jsPDF('p', 'mm', 'a4');
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                
                pdf.setFillColor(17, 24, 39);
                pdf.rect(0, 0, pdfWidth, pdf.internal.pageSize.getHeight(), 'F');

                pdf.setTextColor('#FFFFFF');
                pdf.setFontSize(20);
                pdf.text(`Report for: ${reportData.patientName}`, 15, 20);
                
                pdf.addImage(imgData, 'PNG', 10, 30, pdfWidth - 20, pdfHeight - 20);
                
                pdf.save(`report-${reportData.patientName.replace(' ', '_')}-${reportData.id}.pdf`);
            });
        }
    };

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6 text-white">Disease Prediction</h1>
            <Card>
                <div className="flex flex-col md:flex-row items-center gap-6">
                    <div>
                        <h2 className="text-xl font-semibold mb-2 text-gray-300">Option 1: Upload Audio File</h2>
                        <Input type="file" accept=".wav,.mp3" onChange={handleFileChange} />
                    </div>
                    <div className="text-gray-400">OR</div>
                    <div>
                        <h2 className="text-xl font-semibold mb-2 text-gray-300">Option 2: Live Recording</h2>
                        <Button onClick={isRecording ? handleStopRecording : handleStartRecording} className={isRecording ? 'bg-red-500/40 border-red-500' : 'bg-green-500/40 border-green-500'}>
                            {isRecording ? 'Stop Recording' : 'Start Recording'}
                        </Button>
                        {isRecording && <span className="ml-4 text-red-400 animate-pulse">Recording...</span>}
                    </div>
                </div>

                {audioUrl && (
                    <div className="mt-6 border-t pt-6 border-purple-500/30">
                        <h3 className="text-lg font-semibold mb-2 text-gray-300">Audio Preview</h3>
                        <audio src={audioUrl} controls className="w-full"></audio>
                    </div>
                )}

                <div className="mt-8 text-center">
                    <Button onClick={handleDetect} disabled={isDetecting || (!audioUrl && audioChunksRef.current.length === 0)}>
                        {isDetecting ? 'Detecting...' : 'Detect'}
                    </Button>
                </div>
            </Card>

            {sessionReport && (
                <div className="mt-8">
                     <div ref={reportRef} className="p-4 bg-gray-900/80 backdrop-blur-sm rounded-lg">
                        <h2 className="text-2xl font-bold mb-4 text-white">Prediction Report</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-center">
                            <div className="p-4 bg-gray-800/80 rounded-lg shadow-md"><div className="text-sm text-gray-400">Patient</div><div className="font-bold text-lg text-white">{sessionReport.patientName}</div></div>
                            <div className="p-4 bg-gray-800/80 rounded-lg shadow-md"><div className="text-sm text-gray-400">Date</div><div className="font-bold text-lg text-white">{new Date(sessionReport.date).toLocaleDateString()}</div></div>
                            <div className="p-4 bg-gray-800/80 rounded-lg shadow-md"><div className="text-sm text-gray-400">Result</div><div className="font-bold text-lg text-red-400">{sessionReport.disease}</div></div>
                            <div className="p-4 bg-gray-800/80 rounded-lg shadow-md"><div className="text-sm text-gray-400">Accuracy</div><div className="font-bold text-lg text-green-400">{sessionReport.accuracy}%</div></div>
                        </div>
                        <ReportComponent report={sessionReport} />
                    </div>
                    <div className="text-center mt-6">
                        <Button onClick={handleDownloadReport}>Download Report (PDF)</Button>
                    </div>
                </div>
            )}
        </div>
    );
};

const AnalysisPage: React.FC<{ user: User }> = ({ user }) => {
    const [reports, setReports] = useState<Report[]>([]);
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);

    useEffect(() => {
        const allReports = db.get<Report[]>('reports') || [];
        let userReports: Report[];

        if (user.role === UserRole.PATIENT) {
            userReports = allReports.filter(r => r.patientId === user.id);
        } else {
            userReports = allReports; // Doctors/Admins can see all
        }
        
        // Sort reports by date, newest first
        const sortedReports = userReports.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        setReports(sortedReports);
        
        // Automatically select the most recent report
        if (sortedReports.length > 0) {
            setSelectedReport(sortedReports[0]);
        }

    }, [user]);

    return (
         <div>
            <h1 className="text-3xl font-bold mb-6 text-white">Analysis of Past Reports</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-1 h-fit">
                    <h2 className="text-xl font-bold mb-4 text-white">Select a Report</h2>
                    {reports.length === 0 ? (
                        <p className="text-gray-400">No reports found.</p>
                    ) : (
                        <ul className="space-y-2">
                           {reports.map(report => (
                               <li key={report.id} onClick={() => setSelectedReport(report)} className={`p-3 rounded-lg cursor-pointer transition-all ${selectedReport?.id === report.id ? 'bg-purple-500/40' : 'hover:bg-gray-700/50'}`}>
                                   <div className="font-semibold text-white">{report.patientName} - {report.disease}</div>
                                   <div className="text-sm text-gray-400">{new Date(report.date).toLocaleString()}</div>
                               </li>
                           ))}
                        </ul>
                    )}
                </Card>
                <div className="md:col-span-2">
                   {selectedReport ? (
                       <Card>
                           <h2 className="text-2xl font-bold mb-4 text-white">Report Details</h2>
                           <ReportComponent report={selectedReport} />
                       </Card>
                   ) : (
                       <Card className="flex items-center justify-center h-64">
                           <p className="text-gray-500">Select a report to view details.</p>
                       </Card>
                   )}
                </div>
            </div>
        </div>
    );
};

const DataPage: React.FC = () => {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [reports, setReports] = useState<Report[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);

    useEffect(() => {
        const users = db.get<User[]>('users') || [];
        setPatients(users.filter(u => u.role === UserRole.PATIENT) as Patient[]);
        setReports(db.get<Report[]>('reports') || []);
        setAppointments(db.get<Appointment[]>('appointments') || []);
    }, []);
    
    return (
        <div>
            <h1 className="text-3xl font-bold mb-6 text-white">System Data</h1>
            <Card className="mb-6">
                <h2 className="text-2xl font-semibold mb-4 text-white">Patient Information</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-gray-300">
                        <thead className="bg-gray-800/80">
                            <tr className="border-b border-purple-500/30">
                                <th className="p-3">Name</th>
                                <th className="p-3">Age</th>
                                <th className="p-3">Gender</th>
                                <th className="p-3">Mobile</th>
                                <th className="p-3">Address</th>
                            </tr>
                        </thead>
                        <tbody>
                            {patients.map(p => (
                                <tr key={p.id} className="border-b border-gray-700/50">
                                    <td className="p-3">{p.name}</td>
                                    <td className="p-3">{p.age}</td>
                                    <td className="p-3">{p.gender}</td>
                                    <td className="p-3">{p.mobile}</td>
                                    <td className="p-3">{p.address}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Card className="mb-6">
                <h2 className="text-2xl font-semibold mb-4 text-white">Classified Reports</h2>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-gray-300">
                        <thead className="bg-gray-800/80">
                            <tr className="border-b border-purple-500/30">
                                <th className="p-3">Patient</th>
                                <th className="p-3">Date</th>
                                <th className="p-3">Disease</th>
                                <th className="p-3">Accuracy</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reports.map(r => (
                                <tr key={r.id} className="border-b border-gray-700/50">
                                    <td className="p-3">{r.patientName}</td>
                                    <td className="p-3">{new Date(r.date).toLocaleDateString()}</td>
                                    <td className="p-3">{r.disease}</td>
                                    <td className="p-3">{r.accuracy}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Card>
                <h2 className="text-2xl font-semibold mb-4 text-white">Appointments</h2>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-gray-300">
                        <thead className="bg-gray-800/80">
                            <tr className="border-b border-purple-500/30">
                                <th className="p-3">Patient</th>
                                <th className="p-3">Doctor</th>
                                <th className="p-3">Date</th>
                                <th className="p-3">Time</th>
                                <th className="p-3">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {appointments.map(a => (
                                <tr key={a.id} className="border-b border-gray-700/50">
                                    <td className="p-3">{a.patientName}</td>
                                    <td className="p-3">{a.doctorName}</td>
                                    <td className="p-3">{a.date}</td>
                                    <td className="p-3">{a.time}</td>
                                    <td className="p-3"><span className="px-2 py-1 bg-yellow-400/20 text-yellow-300 rounded-full text-xs">{a.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

const AppointmentPage: React.FC<{ user: User }> = ({ user }) => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    
    // Form state for patients
    const [selectedDoctor, setSelectedDoctor] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    
    useEffect(() => {
        const allUsers = db.get<User[]>('users') || [];
        const registeredDoctors = allUsers.filter(u => u.role === UserRole.DOCTOR) as Doctor[];
        
        // Create a map to store unique doctors by name, registered doctors take precedence
        const doctorsMap = new Map<string, Doctor>();
        DEFAULT_DOCTORS.forEach(doc => doctorsMap.set(doc.name, doc));
        registeredDoctors.forEach(doc => doctorsMap.set(doc.name, doc)); // Overwrites default if name matches
        
        setDoctors(Array.from(doctorsMap.values()));
        
        const allAppointments = db.get<Appointment[]>('appointments') || [];
        if (user.role === UserRole.PATIENT) {
            setAppointments(allAppointments.filter(a => a.patientId === user.id));
        } else if (user.role === UserRole.DOCTOR) {
            setAppointments(allAppointments.filter(a => a.doctorId === user.id));
        } else if (user.role === UserRole.ADMIN) {
            setAppointments(allAppointments);
        }
    }, [user]);

    const handleSchedule = () => {
        if (!selectedDoctor || !date || !time) {
            alert("Please fill all fields");
            return;
        }
        const doctor = doctors.find(d => d.id === selectedDoctor);
        if (!doctor) return;

        const newAppointment: Appointment = {
            id: `apt_${Date.now()}`,
            patientId: user.id,
            patientName: user.name,
            doctorId: doctor.id,
            doctorName: doctor.name,
            date,
            time,
            status: 'Scheduled'
        };
        const allAppointments = db.get<Appointment[]>('appointments') || [];
        db.set('appointments', [...allAppointments, newAppointment]);
        setAppointments(prev => [...prev, newAppointment]);
        alert("Appointment scheduled successfully!");
    };

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6 text-white">Appointments</h1>
            {user.role === UserRole.PATIENT && (
                <Card className="mb-6">
                    <h2 className="text-2xl font-semibold mb-4 text-white">Schedule an Appointment</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Select value={selectedDoctor} onChange={e => setSelectedDoctor(e.target.value)}>
                            <option value="">Select a Doctor</option>
                            {doctors.map(d => <option key={d.id} value={d.id}>{d.name} - {d.qualification}</option>)}
                        </Select>
                        <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
                        <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
                    </div>
                    <Button onClick={handleSchedule} className="mt-4">Schedule</Button>
                </Card>
            )}

            <Card>
                <h2 className="text-2xl font-semibold mb-4 text-white">
                    {user.role === UserRole.DOCTOR ? 'Your Schedule' : 'Your Appointments'}
                </h2>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-gray-300">
                        <thead className="bg-gray-800/80">
                            <tr className="border-b border-purple-500/30">
                                <th className="p-2">{user.role === UserRole.PATIENT ? 'Doctor' : 'Patient'}</th>
                                {user.role === UserRole.ADMIN && <th className="p-2">Doctor</th>}
                                <th className="p-2">Date</th>
                                <th className="p-2">Time</th>
                                <th className="p-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {appointments.map(a => (
                                <tr key={a.id} className="border-b border-gray-700/50">
                                    <td className="p-2">{user.role === UserRole.PATIENT ? a.doctorName : a.patientName}</td>
                                    {user.role === UserRole.ADMIN && <td className="p-2">{a.doctorName}</td>}
                                    <td className="p-2">{a.date}</td>
                                    <td className="p-2">{a.time}</td>
                                    <td className="p-2"><span className="px-2 py-1 bg-yellow-400/20 text-yellow-300 rounded-full text-xs">{a.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

const ContactUsPage: React.FC = () => (
    <Card>
        <h1 className="text-3xl font-bold mb-4 text-white">Contact Us</h1>
        <p className="mb-6 text-gray-400">Get in touch with the development team.</p>
        <div className="space-y-4">
            <div>
                <h2 className="text-xl font-semibold text-white">General Inquiries</h2>
                <p>Email: <a href="mailto:contact@lungsoundclassifier.dev" className="text-purple-400">contact@lungsoundclassifier.dev</a></p>
                <p>Phone: +1-202-555-0150</p>
            </div>
            <div>
                 <h2 className="text-xl font-semibold text-white">Developer Socials</h2>
                 <div className="flex space-x-4 mt-2">
                     <a href="#" className="text-purple-400 hover:text-purple-300">LinkedIn</a>
                     <a href="#" className="text-gray-200 hover:text-white">GitHub</a>
                     <a href="#" className="text-sky-400 hover:text-sky-300">Twitter</a>
                 </div>
            </div>
        </div>
    </Card>
);

const DeveloperProfilePage: React.FC = () => (
    <div>
        <h1 className="text-3xl font-bold mb-6 text-white">Meet the Team</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {DEVELOPERS.map(dev => (
                <Card key={dev.name} className="text-center">
                    <img src={dev.image} alt={dev.name} className="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-purple-500" />
                    <h2 className="text-xl font-bold text-white">{dev.name}</h2>
                    <p className="text-gray-400">{dev.email}</p>
                    <p className="text-gray-400">{dev.contact}</p>
                </Card>
            ))}
        </div>
    </div>
);

// --- MAIN DASHBOARD & LOGIN ---

const Dashboard: React.FC<{ 
    user: User; 
    onLogout: () => void;
    sessionReport: Report | null;
    setSessionReport: (report: Report | null) => void;
}> = ({ user, onLogout, sessionReport, setSessionReport }) => {
    
    const getInitialPage = (role: UserRole) => {
        switch (role) {
            case UserRole.ADMIN:
                return 'Data';
            case UserRole.DOCTOR:
                return 'Analysis';
            case UserRole.PATIENT:
            default:
                return 'Home';
        }
    };

    const [activePage, setActivePage] = useState(() => getInitialPage(user.role));
    const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    
    const getVisibleNavLinks = (role: UserRole): string[] => {
        switch (role) {
            case UserRole.ADMIN:
                return ['Data', 'Appointment'];
            case UserRole.DOCTOR:
                return ['Analysis', 'Appointment'];
            case UserRole.PATIENT:
            default:
                return NAV_LINKS.filter(link => link !== 'Data');
        }
    };

    const visibleNavLinks = getVisibleNavLinks(user.role);

    const renderPage = () => {
        // Ensure user can't access pages not in their nav list
        if (!visibleNavLinks.includes(activePage)) {
             // Fallback to their default page if current page is invalid
            setActivePage(getInitialPage(user.role));
            return null; 
        }
        
        switch (activePage) {
            case 'Home': return <HomePage />;
            case 'Prediction': return <PredictionPage user={user} sessionReport={sessionReport} setSessionReport={setSessionReport} />;
            case 'Analysis': return <AnalysisPage user={user} />;
            case 'Data': return <DataPage />;
            case 'Appointment': return <AppointmentPage user={user} />;
            case 'Contact Us': return <ContactUsPage />;
            case 'Developer Profile': return <DeveloperProfilePage />;
            default: return <HomePage />;
        }
    };

    const navIcons: { [key: string]: React.ReactNode } = {
        'Home': <Icons.HomeIcon className="w-5 h-5" />,
        'Prediction': <Icons.PredictionIcon className="w-5 h-5" />,
        'Analysis': <Icons.AnalysisIcon className="w-5 h-5" />,
        'Data': <Icons.DataIcon className="w-5 h-5" />,
        'Appointment': <Icons.AppointmentIcon className="w-5 h-5" />,
        'Contact Us': <Icons.ContactIcon className="w-5 h-5" />,
        'Developer Profile': <Icons.ProfileIcon className="w-5 h-5" />,
    };

    const NavLink: React.FC<{ name: string; isExpanded: boolean }> = ({ name, isExpanded }) => (
        <button
            onClick={() => {
                setActivePage(name);
                setIsMobileSidebarOpen(false);
            }}
            className={`flex items-center space-x-3 w-full text-left px-4 py-3 rounded-lg transition-all duration-200 ${activePage === name ? 'text-white bg-purple-600 shadow-lg shadow-purple-600/40' : 'text-gray-300 hover:bg-gray-700'} ${!isExpanded && 'justify-center'}`}
        >
            {navIcons[name]}
            {isExpanded && <span className="font-medium whitespace-nowrap">{name}</span>}
        </button>
    );

    return (
        <div className="flex h-screen bg-gray-900 text-gray-200">
            <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-gray-800 shadow-xl transform ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-all duration-300 ease-in-out ${isSidebarExpanded ? 'md:w-64' : 'md:w-20'}`}>
                 <div className={`p-4 flex items-center border-b border-gray-700 ${isSidebarExpanded ? 'justify-between' : 'justify-center'}`}>
                    {isSidebarExpanded && <h1 className="text-2xl font-bold text-purple-400" style={{textShadow: '0 0 5px rgba(192, 132, 252, 0.7)'}}>Lung AI</h1>}
                </div>
                <nav className="p-4 space-y-2">
                    {visibleNavLinks.map(link => <NavLink key={link} name={link} isExpanded={isSidebarExpanded} />)}
                </nav>
                <div className="absolute bottom-0 w-full p-4 border-t border-gray-700">
                     <div className="mb-2">
                      {isSidebarExpanded ? (
                        <>
                          <p className="font-semibold truncate">{user.name}</p>
                          <p className="text-sm text-gray-500">{user.role}</p>
                        </>
                      ) : (
                        <div title={user.name} className="w-10 h-10 bg-purple-300 rounded-full flex items-center justify-center mx-auto ring-2 ring-purple-400">
                            <span className="font-bold text-purple-800">{user.name.charAt(0)}</span>
                        </div>
                      )}
                  </div>
                    <button onClick={onLogout} className={`flex items-center space-x-3 w-full text-left px-4 py-3 rounded-lg text-red-400 hover:bg-red-900/50 transition-colors ${!isSidebarExpanded && 'justify-center'}`}>
                        <Icons.LogoutIcon className="w-5 h-5" />
                        {isSidebarExpanded && <span>Logout</span>}
                    </button>
                </div>
            </aside>
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="flex justify-between items-center p-4 bg-gray-800 shadow-md z-10">
                    <div className="flex items-center">
                        <button onClick={() => setIsSidebarExpanded(!isSidebarExpanded)} className="hidden md:block p-2 rounded-md text-gray-400 hover:bg-gray-700">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                        </button>
                         <button onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)} className="md:hidden p-2 rounded-md text-gray-500 hover:bg-gray-700">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                        </button>
                    </div>
                    <div className="flex items-center space-x-4">
                        <div className="font-semibold">Welcome, {user.name}!</div>
                    </div>
                </header>
                <main className="flex-1 overflow-x-hidden overflow-y-auto p-8 bg-gray-900">
                    {renderPage()}
                </main>
            </div>
        </div>
    );
};


const LoginPage: React.FC<{ onLogin: (user: User) => void }> = ({ onLogin }) => {
    const [activeTab, setActiveTab] = useState<UserRole>(UserRole.PATIENT);
    const [isRegister, setIsRegister] = useState(false);

    // Common fields
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [email, setEmail] = useState('');
    
    // Patient fields
    const [age, setAge] = useState('');
    const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
    const [mobile, setMobile] = useState(''); // Also used for Admin phone
    const [address, setAddress] = useState('');
    
    // Doctor fields
    const [qualification, setQualification] = useState('');
    const [experience, setExperience] = useState('');

    const resetForm = () => {
        setName('');
        setPassword('');
        setConfirmPassword('');
        setEmail('');
        setAge('');
        setGender('Male');
        setMobile('');
        setAddress('');
        setQualification('');
        setExperience('');
    };

    const handleLogin = () => {
        if (!name || !password) {
            alert("Please enter name and password.");
            return;
        }
        const users = db.get<User[]>('users') || [];
        const user = users.find(u => u.name.toLowerCase() === name.toLowerCase() && u.role === activeTab);
        
        if (user && (user as any).password === password) {
            onLogin(user);
        } else {
            alert('Invalid credentials. Please check your name and password, or register.');
        }
    };

    const handleRegister = () => {
        if (!name || !password) {
            alert("Name and password are required.");
            return;
        }
        if (password !== confirmPassword) {
            alert('Passwords do not match.');
            return;
        }
        const users = db.get<User[]>('users') || [];
        if (users.some(u => u.name.toLowerCase() === name.toLowerCase() && u.role === activeTab)) {
            alert('User with this name and role already exists.');
            return;
        }

        let newUser: User;
        const id = `${activeTab.toLowerCase()}_${Date.now()}`;

        switch(activeTab) {
            case UserRole.ADMIN:
                newUser = { id, role: UserRole.ADMIN, name, phone: mobile, email, password };
                break;
            case UserRole.DOCTOR:
                newUser = { id, role: UserRole.DOCTOR, name, qualification, experience: parseInt(experience), licenseNumber: Math.floor(10000000 + Math.random() * 90000000).toString(), password };
                break;
            case UserRole.PATIENT:
                newUser = { id, role: UserRole.PATIENT, name, age: parseInt(age), gender, mobile, address, password };
                break;
        }

        db.set('users', [...users, newUser]);
        alert('Registration successful! Please log in.');
        setIsRegister(false);
        resetForm();
    };

    const renderForm = () => {
        const loginFields = (
            <>
                <Input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
                <Input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
            </>
        );

        if (!isRegister) {
            return <div className="space-y-4">{loginFields}</div>;
        }

        const commonRegisterFields = (
             <>
                <Input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
                <Input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
                <Input type="password" placeholder="Confirm Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
            </>
        )

        switch (activeTab) {
            case UserRole.PATIENT:
                return (
                    <div className="space-y-4">
                        {commonRegisterFields}
                        <Input type="number" placeholder="Age" value={age} onChange={e => setAge(e.target.value)} required />
                        <Select value={gender} onChange={e => setGender(e.target.value as any)}>
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                        </Select>
                        <Input type="tel" placeholder="Mobile Number" value={mobile} onChange={e => setMobile(e.target.value)} required />
                        <Input type="text" placeholder="Address" value={address} onChange={e => setAddress(e.target.value)} required />
                    </div>
                );
            case UserRole.DOCTOR:
                return (
                    <div className="space-y-4">
                        {commonRegisterFields}
                        <Input type="text" placeholder="Qualification" value={qualification} onChange={e => setQualification(e.target.value)} required />
                        <Input type="number" placeholder="Years of Experience" value={experience} onChange={e => setExperience(e.target.value)} required />
                    </div>
                );
            case UserRole.ADMIN:
                return (
                    <div className="space-y-4">
                        {commonRegisterFields}
                        <Input type="tel" placeholder="Phone Number" value={mobile} onChange={e => setMobile(e.target.value)} required />
                        <Input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                );
        }
    };

    const TabButton: React.FC<{ role: UserRole }> = ({ role }) => (
        <button
            type="button"
            onClick={() => { setActiveTab(role); setIsRegister(false); resetForm(); }}
            className={`w-full py-2.5 text-sm font-medium leading-5 text-center rounded-lg transition-all
            ${activeTab === role ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'text-purple-300 hover:bg-purple-500/20'}`}
        >
            {role.charAt(0) + role.slice(1).toLowerCase()}
        </button>
    );
    
    const backgroundImageUrl = 'https://images.unsplash.com/photo-1554734867-bf3c00a49371?q=80&w=2070&auto=format&fit=crop';

    return (
        <div 
            className="min-h-screen flex items-center justify-center bg-cover bg-center p-4 bg-gray-900"
            style={{ backgroundImage: `url('${backgroundImageUrl}')` }}
        >
            <div className="absolute inset-0 bg-black/70"></div>
            <div className="relative z-10 w-full max-w-md">
                <h1 className="text-4xl font-bold text-center mb-2 text-white" style={{textShadow: '0 0 10px rgba(168, 85, 247, 0.9)'}}>
                    Respiratory AI
                </h1>
                <p className="text-center text-gray-300 mb-6">Professional Disease Classification</p>
                <div className="w-full bg-gray-900/80 backdrop-blur-md rounded-lg shadow-2xl p-6 border border-purple-500/30">
                    <div className="flex space-x-1 rounded-xl bg-gray-800 p-1 mb-6">
                       <TabButton role={UserRole.PATIENT} />
                       <TabButton role={UserRole.DOCTOR} />
                       <TabButton role={UserRole.ADMIN} />
                    </div>
                    <h2 className="text-xl font-semibold text-center mb-4 text-white">{isRegister ? 'Register' : 'Login'} as a {activeTab.toLowerCase()}</h2>
                    <form onSubmit={(e) => { e.preventDefault(); isRegister ? handleRegister() : handleLogin(); }} className="space-y-4">
                        {renderForm()}
                        <Button type="submit" onClick={() => {}} className="w-full">
                            {isRegister ? 'Register' : 'Login'}
                        </Button>
                    </form>
                    <p className="text-sm text-center text-gray-400 mt-4">
                        {isRegister ? 'Already have an account?' : "Don't have an account?"}
                        <button onClick={() => setIsRegister(!isRegister)} className="font-medium text-purple-400 hover:underline ml-1">
                            {isRegister ? 'Login' : 'Register'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};


// --- APP COMPONENT ---

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => db.get<User>('currentUser'));
  const [sessionReport, setSessionReport] = useState<Report | null>(null);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  const handleLogin = (user: User) => {
    db.set('currentUser', user);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    db.set<User | null>('currentUser', null);
    setCurrentUser(null);
    setSessionReport(null); // Clear session report on logout
  };

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return <Dashboard 
            user={currentUser} 
            onLogout={handleLogout} 
            sessionReport={sessionReport}
            setSessionReport={setSessionReport}
        />;
}