
export interface Question {
    id: string;
    question: string;
    options: string[];
    correctAnswer: number; // Index of the correct option (0-3)
    category: 'Technical' | 'General' | 'Soft Skills';
}

export const questionBank: Question[] = [
    {
        id: 'q1',
        question: 'What is the primary function of React hooks?',
        options: [
            'To handle routing in React applications',
            'To allow using state and other React features in function components',
            'To fetch data from APIs',
            'To style components using CSS-in-JS'
        ],
        correctAnswer: 1,
        category: 'Technical'
    },
    {
        id: 'q2',
        question: 'Which of the following is NOT a JavaScript data type?',
        options: ['Symbol', 'Boolean', 'Float', 'Undefined'],
        correctAnswer: 2,
        category: 'Technical'
    },
    {
        id: 'q3',
        question: 'What does CSS stand for?',
        options: [
            'Creative Style Sheets',
            'Computer Style Sheets',
            'Cascading Style Sheets',
            'Colorful Style Sheets'
        ],
        correctAnswer: 2,
        category: 'Technical'
    },
    {
        id: 'q4',
        question: 'In Node.js, which module is used for file system operations?',
        options: ['http', 'fs', 'path', 'os'],
        correctAnswer: 1,
        category: 'Technical'
    },
    {
        id: 'q5',
        question: 'What is the purpsoe of Git?',
        options: [
            'Database management',
            'Version control',
            'API testing',
            'Server hosting'
        ],
        correctAnswer: 1,
        category: 'Technical'
    },
    {
        id: 'q6',
        question: 'Which HTTP method is typically used to update a resource?',
        options: ['GET', 'POST', 'PUT', 'DELETE'],
        correctAnswer: 2,
        category: 'Technical'
    },
    {
        id: 'q7',
        question: 'What is a closure in JavaScript?',
        options: [
            'A way to close the browser window',
            'A function bundled with its lexical environment',
            'A method to freeze an object',
            'A loop termination condition'
        ],
        correctAnswer: 1,
        category: 'Technical'
    },
    {
        id: 'q8',
        question: 'Which SQL command is used to retrieve data?',
        options: ['INSERT', 'UPDATE', 'DELETE', 'SELECT'],
        correctAnswer: 3,
        category: 'Technical'
    },
    {
        id: 'q9',
        question: 'What is the time complexity of accessing an element in an array by index?',
        options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
        correctAnswer: 0,
        category: 'Technical'
    },
    {
        id: 'q10',
        question: 'You are working on a team project and disagree with a teammate\'s approach. What is the best way to handle it?',
        options: [
            'Tell the manager immediately',
            'Ignore it and do your own part',
            'discuss it with them privately and explain your perspective',
            'Change their code without telling them'
        ],
        correctAnswer: 2,
        category: 'Soft Skills'
    },
    {
        id: 'q11',
        question: 'Which of the following is an example of active listening?',
        options: [
            'Thinking about your response while the other person talks',
            'Interrupting to clarify points immediately',
            'Paraphrasing what the speaker said to ensure understanding',
            'Checking your phone while listening'
        ],
        correctAnswer: 2,
        category: 'Soft Skills'
    },
    {
        id: 'q12',
        question: 'If you complete a task ahead of schedule, what should you do?',
        options: [
            'Take a break for the rest of the day',
            'Keep it a secret to avoid more work',
            'Inform your manager and ask if there are other tasks to help with',
            'Leave early without telling anyone'
        ],
        correctAnswer: 2,
        category: 'Soft Skills'
    },
    {
        id: 'q13',
        question: 'Which number completes the series? 2, 5, 10, 17, ...',
        options: ['24', '26', '25', '27'],
        correctAnswer: 1, // 26 (n^2 + 1)
        category: 'General'
    },
    {
        id: 'q14',
        question: 'What comes next? A, C, F, J, ...',
        options: ['M', 'O', 'N', 'P'],
        correctAnswer: 1, // O (+2, +3, +4, +5)
        category: 'General'
    },
    {
        id: 'q15',
        question: 'Docker is primarily used for...',
        options: [
            'Code compilation',
            'Containerization',
            'Database indexing',
            'Network routing'
        ],
        correctAnswer: 1,
        category: 'Technical'
    },
    {
        id: 'q16',
        question: 'What is the output of "5" + 3 in JavaScript?',
        options: ['8', '53', 'NaN', 'Error'],
        correctAnswer: 1,
        category: 'Technical'
    },
    {
        id: 'q17',
        question: 'Which of these is a NoSQL database?',
        options: ['PostgreSQL', 'MySQL', 'MongoDB', 'Oracle'],
        correctAnswer: 2,
        category: 'Technical'
    },
    {
        id: 'q18',
        question: 'What does API stand for?',
        options: [
            'Application Programming Interface',
            'Advanced Programming Integration',
            'Automated Process Interaction',
            'Application Process Interface'
        ],
        correctAnswer: 0,
        category: 'Technical'
    },
    {
        id: 'q19',
        question: 'In a strict deadline situation, prioritizing tasks is important. Which technique helps?',
        options: [
            'Multitasking everything at once',
            'Eisenhower Matrix (Urgent vs Important)',
            'Doing the easiest tasks first only',
            'Waiting for instructions'
        ],
        correctAnswer: 1,
        category: 'Soft Skills'
    },
    {
        id: 'q20',
        question: 'What is REST in RESTful API?',
        options: [
            'Representational State Transfer',
            'Remote Execution Standard Transfer',
            'Reliable Electronic System Transaction',
            'Recursive State Transition'
        ],
        correctAnswer: 0,
        category: 'Technical'
    }
];

export const getRandomQuestions = (count: number = 10): Question[] => {
    // Shuffle array using Fisher-Yates algorithm
    const shuffled = [...questionBank];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count);
};
