// services/geminiService.ts
import { GoogleGenAI, Type } from "@google/genai";
import type { EvaluationResult, CategorizedQuestions, AutomatedInterview, AutomatedInterviewResult, JobRecord } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
// Updated to gemini-3-flash-preview as per the latest guidelines for general text tasks
const model = 'gemini-3-flash-preview';

// Helper to parse JSON from AI response
const parseJsonResponse = <T>(text: string): T => {
    try {
        // The response may be wrapped in markdown code blocks
        const jsonString = text.replace(/^```json\s*/, '').replace(/```$/, '');
        return JSON.parse(jsonString) as T;
    } catch (e) {
        console.error("Failed to parse JSON response:", text);
        throw new Error("Received an invalid JSON response from the AI.");
    }
};

export const generateJobDescription = async (
  role: string,
  industry: string,
  orgStructure: string,
  orgSize: string,
  seniority: string,
  location: string,
  employmentType: string,
  usageType: string
): Promise<string> => {
  let prompt = '';
  
  // STRICT CHECK: Only use External prompt if explicitly selected.
  // The comparison is now case-insensitive and trimmed to be safe.
  const isExternal = usageType?.trim() === 'External Job Posting';

  const contextData = `
    - Role Title: "${role}"
    - Seniority Level: ${seniority}
    - Industry: "${industry}"
    - Company Size: ${orgSize}
    - Organizational Structure: ${orgStructure}
    - Location: ${location}
    - Employment Type: ${employmentType}
  `;

  if (isExternal) {
    // External Job Posting (Social Media / LinkedIn Style)
    prompt = `
      As an expert Recruitment Marketing Specialist, create a compelling **External Job Posting** optimized for social media (LinkedIn) and job boards.

      **STRICT GUIDELINES:**
      1.  **Format:** Engaging, energetic, and candidate-focused. Use emojis strategically.
      2.  **Tone:** Inviting, modern, and persuasive.
      3.  **Goal:** To attract top talent by highlighting impact and culture.

      **Context:**
      ${contextData}

      **REQUIRED OUTPUT STRUCTURE:**

      **Headline:**
      🚀 We are Hiring: ${role} | ${location} 🌏 | ${employmentType}

      **Introduction:**
      (A hook paragraph describing why this is a great time to join the team and the impact the candidate will have.)

      **🌟 Key Impact Areas:**
      (3-5 bullet points focusing on the "Why" and "What" - exciting projects and responsibilities.)

      **💡 What You Bring:**
      (3-5 bullet points highlighting key skills and mindset required.)

      **🎁 What We Offer:**
      (3-4 bullet points highlighting benefits, culture, flexibility, or growth opportunities.)

      **✅ Requirements:**
      (Brief list of must-have qualifications.)

      **👉 How to Apply:**
      Send your CV to careers@example.com or click Apply!

      #${role.replace(/\s+/g, '')} #${industry.replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '')} #Hiring #CareerOpportunity
    `;
  } else {
    // Internal Corporate JD (Formal Document Style matching the CHRO PDF template)
    prompt = `
      You are an expert HR Specialist and Organizational Development Consultant. 
      Your task is to create a formal **Internal Corporate Job Description (JD)** document.

      **CRITICAL FORMATTING RULES:**
      1.  **PLAIN TEXT ONLY:** Do NOT use Markdown syntax. No '**' for bold, no '##' for headers, no tables.
      2.  **NO ASTERISKS OR DASHES:** Use the bullet character '•' for all lists. Do not use '*' or '-' for list items.
      3.  **PROFESSIONAL LAYOUT:** Use UPPERCASE HEADERS for sections followed by a colon. Use clear vertical spacing.
      4.  **METADATA BLOCK:** Align the top details (Job Title, Location, etc.) neatly as a list.

      **Context:**
      ${contextData}

      **REQUIRED OUTPUT TEMPLATE (Follow this exactly):**

      Job Title:        ${role}
      Job Location:     ${location}
      Function:         ${industry}
      Employment Type:  ${employmentType}
      Line Manager:     [Insert appropriate manager title, e.g. CEO or VP]
      Job Grade:        [Insert estimated Grade, e.g. Grade 9]
      Position ID:      [Generate ID, e.g. ${role.substring(0, 3).toUpperCase()}-001]

      POSITION SUMMARY:
      • [2-4 bullet points describing the strategic purpose of the role]
      • [Focus on oversight, driving performance, and culture]

      PRIMARY DUTIES AND RESPONSIBILITIES:
      • [8-10 comprehensive bullet points tailored to the function]
      • [Focus on strategic initiatives, process improvements, core function management]
      • [Use active verbs: Lead, Drive, Manage, Oversee, Ensure]

      SECONDARY DUTIES AND RESPONSIBILITIES:
      • [3-5 bullet points covering ad-hoc tasks, committee participation, or support functions]

      DIRECT REPORTS:
      • [List specific job titles reporting to this role based on seniority. If none, state "None"]

      ROLE RELATIONSHIPS:
      • Internal: [List key internal stakeholders, e.g. Board, Dept Heads, Line Managers]
      • External: [List external partners, e.g. Consultants, Regulators, Vendors]

      KEY PERFORMANCE INDICATORS:
      • [KPI 1: e.g. Retention rate >85%]
      • [KPI 2: e.g. Operational efficiency >95%]
      • [KPI 3]
      • [KPI 4]
      • [KPI 5]

      KNOWLEDGE AND EXPERIENCE:
      • Education: [Required degrees (e.g. Master's/Bachelor's) and certifications]
      • Experience: [Required years of progressive experience, leadership duration, and specific industry expertise]

      BEHAVIORAL SKILLS:
      • Decisiveness: [Brief description]
      • Strategic Thinking: [Brief description]
      • [Other Skill]: [Brief description]

      COMPETENCIES:
      • [Technical Competency]: [Brief description]
      • [Functional Competency]: [Brief description]
      • [Management Competency]: [Brief description]
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error generating job description:", error);
    throw new Error("Failed to generate job description. Please check your API key and network connection.");
  }
};

const evaluationResultSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: "Candidate full name." },
        email: { type: Type.STRING, description: "Candidate email address extracted from CV. Return null if not found.", nullable: true },
        score: { type: Type.NUMBER, description: "Overall weighted compatibility score (0-100)." },
        executiveSummary: { type: Type.STRING, description: "A high-level professional summary of the fit." },
        
        dimensionScores: {
            type: Type.OBJECT,
            properties: {
                technicalFit: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.NUMBER },
                        justification: { type: Type.STRING }
                    },
                    required: ['score', 'justification']
                },
                experienceQuality: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.NUMBER },
                        justification: { type: Type.STRING }
                    },
                    required: ['score', 'justification']
                },
                culturalFit: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.NUMBER },
                        justification: { type: Type.STRING }
                    },
                    required: ['score', 'justification']
                }
            },
            required: ['technicalFit', 'experienceQuality', 'culturalFit']
        },

        crossFunctionalAnalysis: {
            type: Type.OBJECT,
            properties: {
                isPivot: { type: Type.BOOLEAN, description: "True if candidate is moving from a different industry/function." },
                transferableSkills: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of skills that transfer well to this role." },
                analysis: { type: Type.STRING, description: "Specific analysis of how their different background adds value." }
            },
            required: ['isPivot', 'transferableSkills', 'analysis']
        },

        structuredAnalysis: {
            type: Type.OBJECT,
            properties: {
                experienceRelevance: { type: Type.STRING, description: "Evaluation using the STAR method (Situation, Task, Action, Result) for key roles." },
                technicalSkillsMatch: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            skill: { type: Type.STRING },
                            proficiency: { type: Type.STRING, enum: ['Expert', 'Proficient', 'Familiar', 'Mentioned'] }
                        },
                        required: ['skill', 'proficiency']
                    }
                },
                achievementsAndImpact: { type: Type.STRING, description: "Quantifiable achievements extracted from CV." },
                softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                potentialRedFlags: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['experienceRelevance', 'technicalSkillsMatch', 'achievementsAndImpact', 'softSkills', 'potentialRedFlags']
        },
        questions: {
            type: Type.OBJECT,
            properties: {
                technical: { type: Type.ARRAY, items: { type: Type.STRING } },
                functional: { type: Type.ARRAY, items: { type: Type.STRING } },
                behavioural: { type: Type.ARRAY, items: { type: Type.STRING } },
                leadership: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['technical', 'functional', 'behavioural', 'leadership']
        }
    },
    required: ['name', 'score', 'executiveSummary', 'dimensionScores', 'crossFunctionalAnalysis', 'structuredAnalysis', 'questions']
};


export const evaluateCandidate = async (jobDescription: string, cvText: string): Promise<EvaluationResult> => {
    const prompt = `
        You are an expert **Talent Acquisition Strategist** and **HR Analyst**. 
        Your task is to evaluate a candidate's CV against a Job Description (JD) using **Evidence-Based Evaluation Methodology**.

        **Job Description:**
        ---
        ${jobDescription}
        ---

        **Candidate's CV:**
        ---
        ${cvText}
        ---

        **Evaluation Guidelines:**
        1.  **Multi-Dimensional Scoring:** Break down the evaluation into Technical Fit (Hard Skills), Experience Quality (Depth/Relevance), and Cultural Fit/Soft Skills.
        2.  **Cross-Functional Movement:** actively look for **Transferable Skills** if the candidate is pivoting from a different industry or function. Do not penalize simply for different job titles; analyze the underlying competencies (e.g., Project Management in Construction -> Project Management in Tech).
        3.  **STAR Method:** When analyzing experience, look for evidence of the STAR method (Situation, Task, Action, Result). Prioritize candidates who show quantifiable impact over just responsibilities.
        4.  **Email Extraction:** Extract the candidate's email address from the CV text.
        5.  **Standardized Output:** Ensure every evaluation follows the exact JSON structure provided.

        **Task Instructions:**
        -   Calculate a weighted \`score\` (0-100) based on the dimensions.
        -   In \`crossFunctionalAnalysis\`, explicitly identify if this is a career pivot and list specific skills that bridge the gap.
        -   In \`structuredAnalysis.experienceRelevance\`, summarize their fit focusing on "Actions" and "Results".
        -   Generate tailored interview questions based on the gaps found.

        Please perform the evaluation and return ONLY the JSON object that adheres to the provided schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: evaluationResultSchema
            }
        });
        
        return parseJsonResponse<EvaluationResult>(response.text);
    } catch (error) {
        console.error("Error evaluating candidate:", error);
        throw new Error("Failed to evaluate candidate. The AI model may be experiencing issues.");
    }
};

export const regenerateQuestion = async (
    jobDescription: string,
    cvText: string,
    category: keyof CategorizedQuestions,
    existingQuestions: string[]
): Promise<string> => {
    const prompt = `
        You are an expert interviewer. Your task is to generate one new, insightful interview question for a candidate.

        **Context:**
        - Job Description: Provided below.
        - Candidate CV: Provided below.
        - Question Category: ${category}
        - Existing Questions (do not repeat these):
          ${existingQuestions.map(q => `- ${q}`).join('\n')}

        **Job Description:**
        ---
        ${jobDescription}
        ---

        **Candidate's CV:**
        ---
        ${cvText}
        ---

        Generate one new, single, well-formulated interview question relevant to the category and the candidate's profile. Return ONLY the question text itself, with no extra formatting or numbering.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt
        });
        return response.text.trim();
    } catch (error) {
        console.error(`Error regenerating ${category} question:`, error);
        throw new Error(`Failed to generate a new ${category} question.`);
    }
};

export const generateAnswerPointers = async (
    jobDescription: string,
    cvText: string,
    question: string
): Promise<string[]> => {
    const prompt = `
        You are an expert hiring manager. For the following interview question, provide a list of key points and concepts that an ideal candidate would mention in their answer. The answer should be tailored to the provided job description and the candidate's CV.

        **Interview Question:** "${question}"

        **Job Description:**
        ---
        ${jobDescription}
        ---

        **Candidate's CV:**
        ---
        ${cvText}
        ---

        **Instructions:**
        1. Provide 3-5 bullet points.
        2. Keep each bullet point very brief and concise (a few key words or a short phrase). This is for quick reference during a live interview.
        3. Start each point with a hyphen (-).
        4. Return ONLY the bulleted list.
    `;
    
    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt
        });
        return response.text.split('\n').map(p => p.replace(/^- /, '').trim()).filter(Boolean);
    } catch (error) {
        console.error("Error generating answer pointers:", error);
        throw new Error("Failed to generate answer pointers.");
    }
};

const automatedInterviewSchema = {
    type: Type.OBJECT,
    properties: {
        discQuestions: {
            type: Type.ARRAY,
            description: "9 DISC-based behavioral questions.",
            items: {
                type: Type.OBJECT,
                properties: {
                    question: { type: Type.STRING, description: "The situational question." },
                    options: {
                        type: Type.ARRAY,
                        description: "Exactly 4 options, each corresponding to a DISC trait.",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                text: { type: Type.STRING },
                                trait: { type: Type.STRING, enum: ['D', 'I', 'S', 'C'] }
                            },
                            required: ['text', 'trait']
                        }
                    }
                },
                required: ['question', 'options']
            }
        },
        psychometricQuestions: {
            type: Type.ARRAY,
            description: "9 psychometric/cognitive questions.",
            items: {
                type: Type.OBJECT,
                properties: {
                    question: { type: Type.STRING },
                    options: {
                        type: Type.ARRAY,
                        description: "Exactly 4 multiple-choice options.",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                text: { type: Type.STRING }
                            },
                            required: ['text']
                        }
                    }
                },
                required: ['question', 'options']
            }
        },
        criticalThinkingQuestions: {
            type: Type.ARRAY,
            description: "2 open-ended critical thinking questions.",
            items: {
                type: Type.OBJECT,
                properties: {
                    question: { type: Type.STRING }
                },
                required: ['question']
            }
        }
    },
    required: ['discQuestions', 'psychometricQuestions', 'criticalThinkingQuestions']
};

export const generateAutomatedInterview = async (job: JobRecord, cvText: string): Promise<AutomatedInterview> => {
     const prompt = `
        As an expert psychometric assessment designer, create a 20-question automated interview tailored to a candidate based on their CV and a specific job description.

        **Job Description:**
        ---
        ${job.jobDescription}
        ---

        **Candidate's CV:**
        ---
        ${cvText}
        ---

        **Instructions:**
        1.  Generate exactly 9 DISC-based behavioral questions. Each question must have exactly 4 multiple-choice options, with each option corresponding to one of the DISC traits (D, I, S, C). The questions should be situational and relevant to the role.
        2.  Generate exactly 9 psychometric/cognitive questions. Each question must have exactly 4 multiple-choice options. These should test logical reasoning, problem-solving, and decision-making skills relevant to the job's seniority and domain.
        3.  Generate exactly 2 open-ended critical thinking questions that require a short text-based answer. These should challenge the candidate to analyze a situation or solve a complex problem related to their potential role.

        Return ONLY the JSON object that adheres to the provided schema. Do not include any other text or markdown.
    `;
    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: automatedInterviewSchema
            }
        });
        
        return parseJsonResponse<AutomatedInterview>(response.text);
    } catch (error) {
        console.error("Error generating automated interview:", error);
        throw new Error("Failed to generate the automated interview questions.");
    }
};

const automatedInterviewResultSchema = {
    type: Type.OBJECT,
    properties: {
        overallScore: { type: Type.NUMBER, description: "A holistic score from 0 to 100 representing the candidate's performance in the assessment." },
        discProfile: {
            type: Type.OBJECT,
            properties: {
                dominance: { type: Type.NUMBER, description: "Score (0-100) for Dominance trait." },
                influence: { type: Type.NUMBER, description: "Score (0-100) for Influence trait." },
                steadiness: { type: Type.NUMBER, description: "Score (0-100) for Steadiness trait." },
                conscientiousness: { type: Type.NUMBER, description: "Score (0-100) for Conscientiousness trait." },
                summary: { type: Type.STRING, description: "A 2-3 sentence summary of the candidate's DISC profile." }
            },
            required: ['dominance', 'influence', 'steadiness', 'conscientiousness', 'summary']
        },
        cognitiveAnalysis: {
            type: Type.OBJECT,
            properties: {
                logicalReasoning: { type: Type.NUMBER, description: "Score (0-100) for logical reasoning skills." },
                decisionMaking: { type: Type.NUMBER, description: "Score (0-100) for decision-making ability." },
                integrity: { type: Type.NUMBER, description: "Inferred integrity level (0-100) based on answers." },
                adaptability: { type: Type.NUMBER, description: "Inferred adaptability level (0-100)." }
            },
            required: ['logicalReasoning', 'decisionMaking', 'integrity', 'adaptability']
        },
        criticalThinkingAnalysis: { type: Type.STRING, description: "A detailed analysis of the candidate's answers to the open-ended critical thinking questions." },
        summary: { type: Type.STRING, description: "An overall summary from an 'AI Psychologist' perspective, synthesizing all results into a coherent profile of the candidate's suitability for the role." }
    },
    required: ['overallScore', 'discProfile', 'cognitiveAnalysis', 'criticalThinkingAnalysis', 'summary']
};

export const evaluateAutomatedInterview = async (
    job: JobRecord,
    cvText: string,
    interview: AutomatedInterview,
    answers: (string | { trait: string } | null)[]
): Promise<AutomatedInterviewResult> => {
    const prompt = `
        As an expert AI psychologist and recruitment analyst, evaluate a candidate's submitted answers from an automated interview.

        **Context:**
        - Job Description: Provided below.
        - Candidate's CV: Provided below.

        **Interview Questions and Candidate's Answers:**
        ---
        ${JSON.stringify({ questions: interview, answers }, null, 2)}
        ---

        **Job Description:**
        ---
        ${job.jobDescription}
        ---
        
        **Candidate's CV:**
        ---
        ${cvText}
        ---

        **Evaluation Task:**
        1.  **Analyze DISC Answers:** Based on the options chosen (which have a 'trait' property), calculate the candidate's scores for Dominance, Influence, Steadiness, and Conscientiousness. Provide a summary of their behavioral profile.
        2.  **Analyze Cognitive Answers:** Evaluate the answers to the psychometric questions to score the candidate on logical reasoning, decision-making, integrity, and adaptability.
        3.  **Analyze Critical Thinking Answers:** Assess the free-text answers for depth of thought, clarity, and problem-solving ability. Provide a written analysis.
        4.  **Calculate Overall Score:** Provide a single, holistic score from 0 to 100 that reflects the candidate's overall performance and suitability.
        5.  **Provide a Final Summary:** Write a concluding summary as an "AI Psychologist," synthesizing all the findings into a cohesive analysis of the candidate.

        Return ONLY the JSON object that adheres to the provided schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: automatedInterviewResultSchema,
            }
        });
        
        return parseJsonResponse<AutomatedInterviewResult>(response.text);
    } catch (error) {
        console.error("Error evaluating automated interview:", error);
        throw new Error("Failed to evaluate automated interview results.");
    }
};