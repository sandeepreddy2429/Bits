import React, { useState } from 'react'
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts'
import confetti from 'canvas-confetti'
import { Brain, RefreshCw, CheckCircle, ArrowRight } from 'lucide-react'
// Note: Removed the '@tensorflow/tfjs' import since ML is now handled by the backend!

export default function MLQuiz() {
  const [currentStep, setCurrentStep] = useState(0) // 0 to 7 (8 questions)
  const [answers, setAnswers] = useState([]) // stores profile string for each question
  const [result, setResult] = useState(null)
  const [isLoading, setIsLoading] = useState(false) // Added loading state for API call

  const questions = [
    {
      q: "Which of the following topics excites you the most?",
      options: [
        { text: "Teaching algorithms to recognize handwriting or objects.", profile: "aiml" },
        { text: "Building robust backend servers and databases.", profile: "it" },
        { text: "Creating elegant user interfaces with CSS and animations.", profile: "ca" },
        { text: "Securing networks and configuring clouds.", profile: "bca" }
      ]
    },
    {
      q: "How do you prefer to spend a Sunday afternoon?",
      options: [
        { text: "Solving logic puzzles, math models, or statistical riddles.", profile: "aiml" },
        { text: "Writing clean scripts to automate desktop folders.", profile: "it" },
        { text: "Redesigning the logo or UI of your favorite mobile app.", profile: "ca" },
        { text: "Configuring a custom home router or cloud file server.", profile: "bca" }
      ]
    },
    {
      q: "Which tool or environment would you choose first?",
      options: [
        { text: "Python, Jupyter Notebook, and Pandas libraries.", profile: "aiml" },
        { text: "VS Code, NodeJS, and SQL databases.", profile: "bca" },
        { text: "Figma design boards and React styling frameworks.", profile: "ca" },
        { text: "Linux terminal commands and AWS cloud consoles.", profile: "it" }
      ]
    },
    {
      q: "When a software application crashes, where do you start looking?",
      options: [
        { text: "Analyzing input parameters and statistical anomalies.", profile: "aiml" },
        { text: "Reviewing database query exceptions and server route errors.", profile: "bca" },
        { text: "Inspecting UI rendering errors in the browser console.", profile: "ca" },
        { text: "Checking network latency, server uptime, and ports.", profile: "it" }
      ]
    },
    {
      q: "What is your philosophy on mathematics?",
      options: [
        { text: "Math is beautiful - I love statistics and probability.", profile: "aiml" },
        { text: "Math is a helpful logic system for structural loops.", profile: "bca" },
        { text: "Math is good, but I prefer visual spatial design.", profile: "ca" },
        { text: "Math is key for cryptography and protocol packets.", profile: "it" }
      ]
    },
    {
      q: "What kind of projects do you want to feature on your resume?",
      options: [
        { text: "A neural network that predicts housing pricing data.", profile: "aiml" },
        { text: "A full-stack e-commerce store with secure checkouts.", profile: "bca" },
        { text: "A sleek portfolio website with micro-animations.", profile: "ca" },
        { text: "A secure VPC network set up on Amazon Web Services.", profile: "it" }
      ]
    },
    {
      q: "In a team tech project, what role is naturally yours?",
      options: [
        { text: "The Analyst - crunching data models and algorithms.", profile: "aiml" },
        { text: "The Core Coder - writing APIs, schemas, and queries.", profile: "bca" },
        { text: "The UI Artist - formatting typography, spacing, and styling.", profile: "ca" },
        { text: "The DevOps - deploying containers and managing routers.", profile: "it" }
      ]
    },
    {
      q: "Which word best describes your learning style?",
      options: [
        { text: "Analytical - I look for patterns and correlations.", profile: "aiml" },
        { text: "Structured - I like building code files step by step.", profile: "bca" },
        { text: "Creative - I like styling visually interactive items.", profile: "ca" },
        { text: "Practical - I like setting up systems and configurations.", profile: "it" }
      ]
    }
  ]

  const profilesInfo = {
    aiml: {
      title: "AI & ML Specialist",
      desc: "You have a strong affinity for pattern matching, probability, statistics, and neural networks. You enjoy building data-driven algorithms and training intelligent models.",
      course: "AI & ML",
      link: "/admission",
      color: "text-purple-400"
    },
    bca: {
      title: "Full Stack Developer",
      desc: "You love core application logic, database architectures, APIs, and writing clean structural loops. Building comprehensive web applications is your strength.",
      course: "BCA",
      link: "/admission",
      color: "text-blue-400"
    },
    ca: {
      title: "Interactive Application Designer",
      desc: "You prioritize the user interface, micro-animations, styling, and visual aesthetics. Crafting premium user experiences is what drives your motivation.",
      course: "BSc CA & IT",
      link: "/admission",
      color: "text-pink-400"
    },
    it: {
      title: "Cloud & Networks Architect",
      desc: "You excel at practical infrastructure, script automation, secure server setups, hosting, deployment workflows, and network protocols.",
      course: "BSc IT",
      link: "/admission",
      color: "text-cyan-400"
    }
  }

  const handleSelectOption = (profile) => {
    const updatedAnswers = [...answers, profile]
    setAnswers(updatedAnswers)

    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      processMLResults(updatedAnswers)
    }
  }
const processMLResults = async (userAnswers) => {
  setIsLoading(true);
  try {
    // Optional check: Ensure exactly 8 answers are being sent to avoid 400 errors
    if (!userAnswers || userAnswers.length !== 8) {
      throw new Error("Invalid input: Exactly 8 answers are required.");
    }

    // 1. Send the POST request to your live Render Backend
const response = await fetch("https://ml-backend-irt7.onrender.com/predict", {
        method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ answers: userAnswers })
    });

    if (!response.ok) {
      // Try to parse error details from the Flask server if available
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Server responded with status ${response.status}`);
    }

    // 2. Parse the JSON response from Flask
    const data = await response.json();

    // 3. Update the UI state with the backend's prediction
    setResult({
      profile: data.profile,
      scores: data.scores
    });

    // Confetti blast!
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });

  } catch (error) {
    console.error("API Error:", error);
    // Updated alert text for production environment
    alert(`Could not process your results: ${error.message}. Please try again in a few moments.`);
  } finally {
    setIsLoading(false);
  }
}

  const resetQuiz = () => {
    setCurrentStep(0)
    setAnswers([])
    setResult(null)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-6">
      
      {/* Title */}
      <div className="text-center space-y-3">
        <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Useful Student Tools</span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-white flex items-center justify-center gap-2">
          <Brain className="w-8 h-8 text-blue-500 animate-pulse" /> Quiz with ML Recommendation
        </h1>
        <p className="text-slate-400 text-xs max-w-xl mx-auto leading-relaxed">
          Answer a series of interest and logic questions. Our backend ML classifier evaluates your tech vector alignment and maps your optimal program path.
        </p>
      </div>

      {!result ? (
        /* Quiz Form Card */
        <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-10 space-y-8 backdrop-blur-sm relative">
          
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-48 space-y-4">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                <p className="text-white text-sm font-semibold">Running Machine Learning Model...</p>
             </div>
          ) : (
            <>
              {/* Progress Index */}
              <div className="flex justify-between items-center text-xs text-slate-450 border-b border-slate-950 pb-3">
                <span>Question {currentStep + 1} of {questions.length}</span>
                <span className="text-blue-400 font-semibold">{Math.round(((currentStep) / questions.length) * 100)}% Complete</span>
              </div>

              <div className="space-y-6">
                <h3 className="text-lg md:text-xl font-bold text-white leading-relaxed">
                  {questions[currentStep].q}
                </h3>

                <div className="grid grid-cols-1 gap-3">
                  {questions[currentStep].options.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(opt.profile)}
                      className="w-full text-left p-4 bg-slate-950/80 hover:bg-slate-900 border border-slate-805 hover:border-blue-500/50 rounded-xl text-xs text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <span>{opt.text}</span>
                      <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* Results Card */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-300">
          
          {/* Left: ML Classifier Vector Output */}
          <div className="bg-slate-900 border border-slate-850 p-6 md:p-8 rounded-3xl space-y-6">
            <div className="space-y-2">
              <span className="text-[10px] text-blue-500 uppercase tracking-widest font-bold">ML Profile Classification</span>
              <h2 className={`text-2xl font-extrabold ${profilesInfo[result.profile].color}`}>
                {profilesInfo[result.profile].title}
              </h2>
            </div>

            <p className="text-slate-300 text-xs leading-relaxed">
              {profilesInfo[result.profile].desc}
            </p>

            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-850 space-y-4">
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle className="w-4.5 h-4.5" />
                <h4 className="font-bold text-xs text-white">Recommended BITS Program</h4>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Based on your vector alignment, we suggest registering for:
              </p>
              <strong className="text-base font-extrabold text-blue-400 uppercase tracking-wider block">
                {profilesInfo[result.profile].course} (3-Year Program)
              </strong>
              <div className="pt-2">
                <a
                  href={profilesInfo[result.profile].link}
                  className="inline-flex items-center gap-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:brightness-110 px-4 py-2.5 rounded-xl text-[11px] font-bold text-white transition-all shadow-md cursor-pointer"
                >
                  Apply Online Now
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <button
              onClick={resetQuiz}
              className="flex items-center gap-1.5 text-xs text-slate-450 hover:text-slate-350 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retake ML Quiz
            </button>
          </div>

          {/* Right: Radar Chart Visual Strength */}
          <div className="bg-slate-900 border border-slate-850 p-6 rounded-3xl space-y-5 flex flex-col justify-center">
            <div className="text-center">
              <h3 className="font-bold text-white text-sm">Your Technology Strength Vector</h3>
              <p className="text-[10px] text-slate-500 mt-1">Radar metrics computed from Neural Network weights.</p>
            </div>

            <div className="h-64 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" radius="70%" data={result.scores}>
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={9} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#334155" fontSize={8} />
                  <Radar name="Strength" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

    </div>
  )
}