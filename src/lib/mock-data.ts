export interface Service {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
}

export interface Institution {
  id: string;
  name: string;
  serviceId: string;
  address: string;
  distance: number;
  lat: number;
  lng: number;
  queueLength: number;
  estimatedWait: number;
  rating: number;
  slots: TimeSlot[];
}

export interface TimeSlot {
  id: string;
  time: string;
  available: boolean;
  predictedWait: number;
  isPeak: boolean;
}

export interface Booking {
  id: string;
  tokenNumber: string;
  service: string;
  institution: string;
  date: string;
  time: string;
  estimatedWait: number;
  status: "upcoming" | "completed" | "cancelled";
  createdAt: string;
}

export const services: Service[] = [
  { id: "banking", name: "Banking Services", icon: "🏦", description: "Account opening, loans, deposits & more", color: "from-blue-500 to-blue-600" },
  { id: "hospital", name: "Hospital Services", icon: "🏥", description: "OPD, lab tests, consultations", color: "from-rose-500 to-rose-600" },
  { id: "passport", name: "Passport Seva", icon: "📘", description: "New passport, renewal, Tatkal", color: "from-indigo-500 to-indigo-600" },
  { id: "loan", name: "Loan Services", icon: "💳", description: "Personal, home & vehicle loans", color: "from-amber-500 to-amber-600" },
  { id: "government", name: "Government Office", icon: "🏛️", description: "Certificates, permits, registrations", color: "from-emerald-500 to-emerald-600" },
  { id: "public", name: "Public Service Center", icon: "📋", description: "Aadhaar, ration card, voter ID", color: "from-violet-500 to-violet-600" },
];

export const generateInstitutions = (serviceId: string): Institution[] => {
  const names: Record<string, string[]> = {
    banking: ["State Bank Main Branch", "HDFC Bank Central", "ICICI Bank Plaza", "Axis Bank Hub", "Punjab National Bank"],
    hospital: ["City General Hospital", "Apollo Clinic", "Max Healthcare", "Fortis Medical Center", "Government District Hospital"],
    passport: ["Passport Seva Kendra Central", "Regional Passport Office", "Post Office PSK", "PSK Mall Road"],
    loan: ["SBI Loan Center", "HDFC Home Finance", "Bajaj Finserv Hub", "LIC Housing Finance"],
    government: ["District Collectorate", "Municipal Corporation Office", "Sub-Registrar Office", "Revenue Office"],
    public: ["CSC Center Main", "Aadhaar Enrollment Center", "e-Seva Center", "Jan Seva Kendra"],
  };

  return (names[serviceId] || names.banking).map((name, i) => ({
    id: `${serviceId}-${i}`,
    name,
    serviceId,
    address: `${Math.floor(Math.random() * 200) + 1}, Sector ${Math.floor(Math.random() * 50) + 1}, City Center`,
    distance: +(Math.random() * 10 + 0.5).toFixed(1),
    lat: 28.6139 + (Math.random() - 0.5) * 0.05,
    lng: 77.209 + (Math.random() - 0.5) * 0.05,
    queueLength: Math.floor(Math.random() * 30) + 2,
    estimatedWait: Math.floor(Math.random() * 45) + 5,
    rating: +(Math.random() * 1.5 + 3.5).toFixed(1),
    slots: generateSlots(),
  }));
};

export const generateSlots = (): TimeSlot[] => {
  const times = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "14:00", "14:30", "15:00", "15:30", "16:00"];
  return times.map((time, i) => ({
    id: `slot-${i}`,
    time,
    available: Math.random() > 0.3,
    predictedWait: Math.floor(Math.random() * 30) + 5,
    isPeak: ["10:00", "10:30", "11:00", "14:00"].includes(time),
  }));
};

export const mockBookings: Booking[] = [
  {
    id: "b1",
    tokenNumber: "BNK-0247",
    service: "Banking Services",
    institution: "State Bank Main Branch",
    date: "2026-03-15",
    time: "10:30",
    estimatedWait: 15,
    status: "upcoming",
    createdAt: "2026-03-11",
  },
  {
    id: "b2",
    tokenNumber: "HSP-0891",
    service: "Hospital Services",
    institution: "Apollo Clinic",
    date: "2026-03-10",
    time: "09:00",
    estimatedWait: 0,
    status: "completed",
    createdAt: "2026-03-08",
  },
];
