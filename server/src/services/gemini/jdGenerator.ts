import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface JDInput {
    role: string;
    industry: string;
    seniority: string;
    orgType: string;
    location?: string;
}

interface GeneratedJD {
    description: string;
    requirements: {
        education: string[];
        experience: string[];
        skills: string[];
        certifications: string[];
    };
}

export async function generateJobDescription(input: JDInput): Promise<GeneratedJD> {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `You are an expert HR consultant following SHRM/CIPD standards. Create a comprehensive, performance-driven and competency-based job description.

Role: ${input.role}
Industry: ${input.industry}
Seniority Level: ${input.seniority}
Organization Type: ${input.orgType}
${input.location ? `Location: ${input.location}` : ''}

Generate a professional job description that includes:

1. **Position Purpose** (2-3 sentences explaining the role's impact)
2. **Key Responsibilities** (6-8 bullet points, action-oriented)
3. **Required Qualifications**
   - Education requirements
   - Experience (years and type)
   - Technical skills
   - Certifications (if applicable)
4. **Preferred Qualifications** (nice-to-haves)
5. **Competencies**
   - Technical competencies (3-4)
   - Behavioral competencies (3-4)
6. **Key Performance Indicators (KPIs)** (4-5 measurable outcomes)
7. **Reporting Structure** (who this role reports to based on seniority)

Format the response as a clean, professional job description ready for posting.
At the end, provide a JSON block with parsed requirements in this format:
\`\`\`json
{
  "education": ["requirement 1", "requirement 2"],
  "experience": ["requirement 1", "requirement 2"],
  "skills": ["skill 1", "skill 2"],
  "certifications": ["cert 1"]
}
\`\`\``;

    try {
        const result = await model.generateContent(prompt);
        const response = result.response.text();

        // Extract JSON requirements
        const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/);
        let requirements = {
            education: [],
            experience: [],
            skills: [],
            certifications: [],
        };

        if (jsonMatch) {
            try {
                requirements = JSON.parse(jsonMatch[1]);
            } catch (e) {
                console.error('Failed to parse requirements JSON:', e);
            }
        }

        // Remove JSON block from description
        const description = response.replace(/```json[\s\S]*?```/g, '').trim();

        return {
            description,
            requirements,
        };
    } catch (error) {
        console.error('Gemini JD generation error:', error);
        throw new Error('Failed to generate job description');
    }
}
