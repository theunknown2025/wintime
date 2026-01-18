import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { format, addDays, setHours, setMinutes, isBefore, isAfter } from 'date-fns';
import { fr } from 'date-fns/locale';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface MeetingSchedulerProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (date: Date) => void;
}

const MeetingScheduler: React.FC<MeetingSchedulerProps> = ({ isOpen, onClose, onSchedule }) => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Generate calendar days
  const generateCalendarDays = () => {
    const days = [];
    const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    // Add previous month's days
    const firstDayOfWeek = startDate.getDay();
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: addDays(startDate, -i - 1),
        isCurrentMonth: false,
      });
    }

    // Add current month's days
    for (let i = 1; i <= endDate.getDate(); i++) {
      days.push({
        date: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i),
        isCurrentMonth: true,
      });
    }

    return days;
  };

  // Generate time slots (8 AM to 6 PM, 30-minute intervals)
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 8; hour <= 18; hour++) {
      for (let minute of [0, 30]) {
        if (hour === 18 && minute === 30) continue; // Skip 18:30
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleTimeClick = (time: string) => {
    setSelectedTime(time);
  };

  const handleSchedule = () => {
    if (selectedDate && selectedTime) {
      const [hours, minutes] = selectedTime.split(':').map(Number);
      const meetingDate = setMinutes(setHours(selectedDate, hours), minutes);
      onSchedule(meetingDate);
      onClose();
    }
  };

  const isDateSelectable = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxDate = addDays(today, 30); // Allow booking up to 30 days in advance
    return !isBefore(date, today) && !isAfter(date, maxDate);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-lg shadow-xl p-6 w-[90vw] max-w-2xl max-h-[85vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Planifier un rendez-vous</h2>
            <Dialog.Close className="text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Calendar */}
            <div className="border rounded-lg p-4">
              <div className="flex justify-between items-center mb-4">
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <h3 className="font-medium">
                  {format(currentMonth, 'MMMM yyyy', { locale: fr })}
                </h3>
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-2">
                {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day) => (
                  <div key={day} className="text-center text-sm font-medium text-gray-600">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {generateCalendarDays().map((day, index) => (
                  <button
                    key={index}
                    onClick={() => isDateSelectable(day.date) && handleDateClick(day.date)}
                    disabled={!isDateSelectable(day.date)}
                    className={`
                      p-2 text-sm rounded-lg
                      ${!day.isCurrentMonth ? 'text-gray-400' : 'text-gray-900'}
                      ${selectedDate && format(selectedDate, 'yyyy-MM-dd') === format(day.date, 'yyyy-MM-dd')
                        ? 'bg-blue-100 text-blue-600'
                        : 'hover:bg-gray-100'}
                      ${!isDateSelectable(day.date) ? 'opacity-50 cursor-not-allowed' : ''}
                    `}
                  >
                    {format(day.date, 'd')}
                  </button>
                ))}
              </div>
            </div>

            {/* Time slots */}
            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-4">Horaires disponibles</h3>
              {selectedDate ? (
                <div className="grid grid-cols-2 gap-2">
                  {generateTimeSlots().map((time) => (
                    <button
                      key={time}
                      onClick={() => handleTimeClick(time)}
                      className={`
                        p-2 text-sm rounded-lg border
                        ${selectedTime === time
                          ? 'bg-blue-100 border-blue-500 text-blue-600'
                          : 'hover:bg-gray-100 border-gray-200'}
                      `}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center">Veuillez d'abord sélectionner une date</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              onClick={handleSchedule}
              disabled={!selectedDate || !selectedTime}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirmer
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default MeetingScheduler; 