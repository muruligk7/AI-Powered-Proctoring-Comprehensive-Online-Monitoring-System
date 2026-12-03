import { useState, useEffect, useCallback } from 'react';
import { Exam } from '@/types';

export type ExamScheduleStatus = 'upcoming' | 'active' | 'ended' | 'always';

export interface ExamScheduleInfo {
  status: ExamScheduleStatus;
  countdown: string | null;
  isAvailable: boolean;
}

export const getExamScheduleStatus = (exam: Exam): ExamScheduleStatus => {
  if (!exam.scheduledStart && !exam.scheduledEnd) {
    return 'always';
  }
  
  const now = new Date();
  
  if (exam.scheduledStart && now < exam.scheduledStart) {
    return 'upcoming';
  }
  
  if (exam.scheduledEnd && now > exam.scheduledEnd) {
    return 'ended';
  }
  
  return 'active';
};

export const formatCountdown = (targetDate: Date): string => {
  const now = new Date();
  const diff = targetDate.getTime() - now.getTime();
  
  if (diff <= 0) return '';
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
};

export const useExamSchedule = (exam: Exam | null): ExamScheduleInfo => {
  const [info, setInfo] = useState<ExamScheduleInfo>({
    status: 'always',
    countdown: null,
    isAvailable: true,
  });

  const updateInfo = useCallback(() => {
    if (!exam) {
      setInfo({ status: 'always', countdown: null, isAvailable: true });
      return;
    }

    const status = getExamScheduleStatus(exam);
    let countdown: string | null = null;
    let isAvailable = true;

    if (status === 'upcoming' && exam.scheduledStart) {
      countdown = formatCountdown(exam.scheduledStart);
      isAvailable = false;
    } else if (status === 'ended') {
      isAvailable = false;
    } else if (status === 'active' && exam.scheduledEnd) {
      countdown = formatCountdown(exam.scheduledEnd);
    }

    setInfo({ status, countdown, isAvailable });
  }, [exam]);

  useEffect(() => {
    updateInfo();
    const interval = setInterval(updateInfo, 1000);
    return () => clearInterval(interval);
  }, [updateInfo]);

  return info;
};
