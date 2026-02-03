import type { AppState, AppAction, InterviewData } from '../types';

export const initialState: AppState = {
  jobs: [],
  activeJobId: null,
};

export function appReducer(state: AppState = initialState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_STATE_FROM_STORAGE': {
      return action.payload || initialState;
    }

    case 'ADD_JOB': {
      return {
        ...state,
        jobs: [action.payload.job, ...state.jobs],
        activeJobId: action.payload.job.id,
      };
    }

    case 'UPDATE_JOB_JD': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? { ...job, jobDescription: action.payload.jobDescription }
            : job
        ),
      };
    }

    case 'SET_ACTIVE_JOB_ID': {
      return {
        ...state,
        activeJobId: action.payload.jobId,
      };
    }

    case 'ADD_CANDIDATES': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? { ...job, candidates: [...job.candidates, ...action.payload.candidates] }
            : job
        ),
      };
    }

    case 'UPDATE_CANDIDATE': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.map(c =>
                  c.id === action.payload.candidateId
                    ? { ...c, ...action.payload.updates }
                    : c
                ),
              }
            : job
        ),
      };
    }

    case 'DELETE_CANDIDATE': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.filter(c => c.id !== action.payload.candidateId),
              }
            : job
        ),
      };
    }

    case 'UPDATE_CANDIDATES_STAGE': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.map(c => {
                  if (action.payload.candidateIds.includes(c.id)) {
                    const newCandidate = { ...c, stage: action.payload.stage };
                    if (action.payload.stage === 'automated_interview') {
                      newCandidate.interviewStatus = 'pending_generation';
                    }
                    if (action.payload.stage === 'manual_interview' && !c.interviewData && c.result) {
                      const q = c.result.questions;
                      newCandidate.interviewData = {
                        technical: q.technical.map(question => ({ question })),
                        functional: q.functional.map(question => ({ question })),
                        behavioural: q.behavioural.map(question => ({ question })),
                        leadership: q.leadership.map(question => ({ question })),
                      };
                    }
                    return newCandidate;
                  }
                  return c;
                }),
              }
            : job
        ),
      };
    }

    case 'UPDATE_INTERVIEW_DATA': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.map(c => {
                  if (c.id === action.payload.candidateId && c.interviewData) {
                    const category = action.payload.category as keyof InterviewData;
                    const updatedCategory = [...c.interviewData[category]];
                    updatedCategory[action.payload.questionIndex] = {
                      ...updatedCategory[action.payload.questionIndex],
                      ...action.payload.updates,
                    };
                    return {
                      ...c,
                      interviewData: { ...c.interviewData, [category]: updatedCategory },
                    };
                  }
                  return c;
                }),
              }
            : job
        ),
      };
    }

    case 'UPDATE_QUESTION': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.map(c => {
                  if (c.id === action.payload.candidateId && c.interviewData) {
                    const category = action.payload.category as keyof InterviewData;
                    const updatedCategory = [...c.interviewData[category]];
                    updatedCategory[action.payload.questionIndex] = {
                      ...updatedCategory[action.payload.questionIndex],
                      question: action.payload.newQuestion,
                      pointers: '',
                    };
                    return {
                      ...c,
                      interviewData: { ...c.interviewData, [category]: updatedCategory },
                    };
                  }
                  return c;
                }),
              }
            : job
        ),
      };
    }

    case 'ADD_CUSTOM_QUESTION': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.map(c => {
                  if (c.id === action.payload.candidateId && c.interviewData) {
                    const category = action.payload.category as keyof InterviewData;
                    const updatedCategory = [
                      ...c.interviewData[category],
                      { question: action.payload.question, isCustom: true }
                    ];
                    return {
                      ...c,
                      interviewData: { ...c.interviewData, [category]: updatedCategory },
                    };
                  }
                  return c;
                }),
              }
            : job
        ),
      };
    }

    case 'SET_HIRING_STATUS': {
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.id === action.payload.jobId
            ? {
                ...job,
                candidates: job.candidates.map(c =>
                  c.id === action.payload.candidateId
                    ? {
                        ...c,
                        hiringStatus: c.hiringStatus === action.payload.status ? undefined : action.payload.status,
                      }
                    : c
                ),
              }
            : job
        ),
      };
    }

    default:
      return state;
  }
}