/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  GraduationCap, 
  Cpu, 
  Calendar, 
  Search, 
  Plus, 
  MoreVertical,
  Award,
  BookOpen,
  Activity,
  X,
  Save,
  Trash2,
  MapPin,
  Phone,
  Book,
  CreditCard,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { AnimatePresence } from 'framer-motion';
import { useSearch } from '../context/SearchContext';
import { ConfirmDialog, ConfirmDialogType } from '../components/ConfirmDialog';

interface Student {
  id: string;
  name: string;
  place: string;
  standard: string;
  school: string;
  contact: string;
  courseType: string;
  duration: string;
  kitType: string;
  kitStatus: string;
  level: string;
  status: string;
  balance: number;
  receivedAmount: number;
  progress: number;
  enrolledAt: any;
  img?: string;
}

export default function Robotics() {
  const { searchQuery } = useSearch();
  const [activeTab, setActiveTab] = useState('students');
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    type: ConfirmDialogType;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    type: 'confirm',
    title: '',
    message: '',
    onConfirm: () => {}
  });
  const [newStudent, setNewStudent] = useState({
    name: '',
    place: '',
    standard: '',
    school: '',
    contact: '',
    courseType: 'Basic Robotics',
    duration: '3 Months',
    kitType: 'Starter Kit',
    kitStatus: 'Pending',
    level: 'Beginner',
    status: 'Active',
    balance: 0,
    receivedAmount: 0,
    progress: 0
  });

  useEffect(() => {
    const path = 'robotics';
    const q = query(collection(db, path), orderBy('enrolledAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentsData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          img: data.img || `https://picsum.photos/seed/${doc.id}/100/100`
        } as Student;
      });
      setStudents(studentsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newStudent.name || !newStudent.contact) {
      setFormError('Please fill in all required fields (Name, Contact).');
      return;
    }

    setIsSubmitting(true);
    try {
      const path = 'robotics';
      await addDoc(collection(db, path), {
        ...newStudent,
        balance: Number(newStudent.balance),
        receivedAmount: Number(newStudent.receivedAmount),
        progress: Number(newStudent.progress),
        enrolledAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid,
        milestones: [
          { title: 'Introduction to Electronics', completed: false },
          { title: 'Microcontroller Basics', completed: false },
          { title: 'Sensor Integration', completed: false },
          { title: 'Final Project', completed: false }
        ]
      });
      setIsModalOpen(false);
      setNewStudent({
        name: '',
        place: '',
        standard: '',
        school: '',
        contact: '',
        courseType: 'Basic Robotics',
        duration: '3 Months',
        kitType: 'Starter Kit',
        kitStatus: 'Pending',
        level: 'Beginner',
        status: 'Active',
        balance: 0,
        receivedAmount: 0,
        progress: 0
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'robotics');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStudent = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'confirm',
      title: 'Remove Student',
      message: 'Are you sure you want to remove this student?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'robotics', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, 'robotics');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const filteredStudents = React.useMemo(() => {
    return students.filter(student => {
      const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           student.id.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [students, searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const avgProgress = students.length > 0 
    ? Math.round(students.reduce((sum, s) => sum + (s.progress || 0), 0) / students.length) 
    : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-headline font-extrabold text-primary tracking-tight">Robotics Academy</h2>
          <p className="text-outline font-medium text-sm md:text-base">Managing the next generation of innovators.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-transform text-sm"
        >
          <Plus className="w-4 h-4" />
          Enroll Student
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: 'Active Students', val: students.length.toString(), icon: Users, color: 'primary', bg: 'bg-primary/10', text: 'text-primary' },
          { label: 'Course Progress', val: `${avgProgress}%`, icon: Activity, color: 'secondary', bg: 'bg-secondary/10', text: 'text-secondary' },
          { label: 'Certifications', val: '42', icon: Award, color: 'tertiary', bg: 'bg-tertiary/10', text: 'text-tertiary' },
          { label: 'Upcoming Labs', val: '12', icon: Calendar, color: 'outline', bg: 'bg-outline/10', text: 'text-outline' },
        ].map((stat) => (
          <div key={stat.label} className="bg-surface-container-low p-4 md:p-6 rounded-xl border-b-4 border-transparent hover:border-primary transition-all">
            <div className={cn("w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center mb-3 md:mb-4", stat.bg)}>
              <stat.icon className={cn("w-4 h-4 md:w-5 md:h-5", stat.text)} />
            </div>
            <p className="text-[10px] md:text-xs font-bold text-outline uppercase tracking-widest">{stat.label}</p>
            <p className="text-xl md:text-3xl font-headline font-black text-on-surface mt-1">{stat.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-4 md:gap-8 border-b border-outline-variant/20 overflow-x-auto no-scrollbar">
        {['students', 'curriculum', 'attendance', 'finance'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "pb-4 text-[10px] md:text-sm font-bold uppercase tracking-widest transition-all relative whitespace-nowrap",
              activeTab === tab ? "text-primary" : "text-outline hover:text-primary/70"
            )}
          >
            {tab}
            {activeTab === tab && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Student List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-surface-container-low rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-primary/5 text-[10px] font-black text-primary uppercase tracking-widest">
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Course Level</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Balance</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-surface-container-lowest transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img src={student.img} alt={student.name} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                        <div>
                          <p className="text-sm font-bold text-on-surface">{student.name}</p>
                          <p className="text-[10px] text-outline font-mono">{student.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-on-surface">{student.level}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full", student.status === 'Active' ? 'bg-secondary' : 'bg-outline')}></span>
                        <span className="text-xs font-bold text-on-surface">{student.status}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn("text-xs font-bold", (student.balance || 0) > 0 ? 'text-error' : 'text-secondary')}>
                        {(student.balance || 0) === 0 ? 'Paid' : `-$${student.balance}`}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleDeleteStudent(student.id)}
                        className="p-2 text-outline hover:text-error transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                          <GraduationCap className="w-8 h-8" />
                        </div>
                        <div>
                          <h3 className="text-lg font-headline font-bold text-on-surface">No students enrolled</h3>
                          <p className="text-sm text-outline max-w-sm mx-auto mt-1">Enroll your first student to start tracking their robotics journey and progress.</p>
                        </div>
                        <button 
                          onClick={() => setIsModalOpen(true)}
                          className="mt-4 flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-bold shadow-lg shadow-primary/20 hover:translate-y-[-2px] transition-all"
                        >
                          <Plus className="w-5 h-5" />
                          Enroll Student
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-surface-container-low p-6 rounded-2xl shadow-sm border-t-4 border-secondary">
            <h4 className="font-headline font-bold text-primary mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Course Spotlight
            </h4>
            <div className="space-y-4">
              <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/10">
                <p className="text-xs font-black text-secondary uppercase tracking-widest mb-1">Advanced AI Integration</p>
                <p className="text-sm font-bold text-on-surface">Neural Network Architectures for Robotics</p>
                <div className="mt-3 flex justify-between items-center">
                  <span className="text-[10px] text-outline font-medium">12 Students Enrolled</span>
                  <button className="text-[10px] font-bold text-primary hover:underline">Details</button>
                </div>
              </div>
              <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/10">
                <p className="text-xs font-black text-primary uppercase tracking-widest mb-1">Hardware Systems</p>
                <p className="text-sm font-bold text-on-surface">Micro-Controller Logic & PCB Fab</p>
                <div className="mt-3 flex justify-between items-center">
                  <span className="text-[10px] text-outline font-medium">24 Students Enrolled</span>
                  <button className="text-[10px] font-bold text-primary hover:underline">Details</button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-primary rounded-2xl p-6 text-on-primary shadow-xl shadow-primary/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-white/20 rounded-lg">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h4 className="font-headline font-bold">Academy Growth</h4>
            </div>
            <p className="text-sm text-on-primary/80 leading-relaxed mb-6">
              Enrollment is up 15% this semester. 8 new workstations have been added to the main lab.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {students.slice(0, 4).map((s) => (
                  <img key={s.id} src={s.img} className="w-8 h-8 rounded-full border-2 border-primary" referrerPolicy="no-referrer" />
                ))}
              </div>
              <span className="text-xs font-bold">+{students.length > 4 ? students.length - 4 : 0} New Enrollees</span>
            </div>
          </div>
        </div>
      </div>

      {/* Enroll Student Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10"
            >
              <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
                <h3 className="text-xl font-headline font-black text-primary">Enroll New Student</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEnrollStudent} className="p-8 space-y-6">
                {formError && (
                  <div className="p-4 bg-error/10 border border-error/20 rounded-xl flex items-center gap-3 text-error text-sm font-bold animate-shake">
                    <AlertCircle className="w-5 h-5" />
                    {formError}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Users className="w-3 h-3" /> Student Name
                    </label>
                    <input 
                      required
                      type="text" 
                      value={newStudent.name}
                      onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
                      placeholder="e.g., Siddharth V."
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Book className="w-3 h-3" /> Standard / Grade
                    </label>
                    <input 
                      type="text" 
                      value={newStudent.standard}
                      onChange={(e) => setNewStudent({...newStudent, standard: e.target.value})}
                      placeholder="e.g., Class 10"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <GraduationCap className="w-3 h-3" /> School
                    </label>
                    <input 
                      type="text" 
                      value={newStudent.school}
                      onChange={(e) => setNewStudent({...newStudent, school: e.target.value})}
                      placeholder="e.g., Loyola School, TVM"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Phone className="w-3 h-3" /> Contact Info
                    </label>
                    <input 
                      type="tel" 
                      value={newStudent.contact}
                      onChange={(e) => setNewStudent({...newStudent, contact: e.target.value})}
                      placeholder="e.g., +91 98765 43210"
                      pattern="[+]?[0-9\s\-]+"
                      title="Please enter a valid phone number"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Cpu className="w-3 h-3" /> Kit Type
                    </label>
                    <select 
                      value={newStudent.kitType}
                      onChange={(e) => setNewStudent({...newStudent, kitType: e.target.value})}
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    >
                      <option value="Starter Kit">Starter Kit</option>
                      <option value="Advanced Kit">Advanced Kit</option>
                      <option value="AI Kit">AI Kit</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <CreditCard className="w-3 h-3" /> Course Fee
                    </label>
                    <input 
                      type="number" 
                      value={newStudent.balance}
                      onChange={(e) => setNewStudent({...newStudent, balance: Number(e.target.value)})}
                      placeholder="₹0.00"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Activity className="w-3 h-3" /> Initial Progress (%)
                    </label>
                    <input 
                      type="number" 
                      min="0"
                      max="100"
                      value={newStudent.progress}
                      onChange={(e) => setNewStudent({...newStudent, progress: Number(e.target.value)})}
                      placeholder="0"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-outline-variant/10 flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-3 rounded-xl font-bold text-outline hover:bg-surface-container-high transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-8 py-3 bg-primary text-on-primary rounded-xl font-bold shadow-lg shadow-primary/20 hover:translate-y-[-2px] active:scale-95 transition-all disabled:opacity-50 disabled:translate-y-0"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {isSubmitting ? 'Enrolling...' : 'Enroll Student'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        type={confirmDialog.type}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
