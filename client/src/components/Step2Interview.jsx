import React from 'react'
import maleVideo from "../assets/videos/male-ai.mp4"
import femaleVideo from "../assets/videos/female-ai.mp4"
import Timer from './Timer'
import { motion as Motion } from "motion/react"
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import { useState } from 'react'
import { useRef } from 'react'
import { useEffect, useEffectEvent } from 'react'
import axios from "axios"
import { ServerUrl } from '../utils/api'
import { BsArrowRight } from 'react-icons/bs'

function Step2Interview({ interviewData, onFinish }) {
  const { interviewId, questions } = interviewData;
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentQuestion = questions[currentIndex];
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [timeLeft, setTimeLeft] = useState(currentQuestion.timeLimit || 60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAIPlaying, setIsAIPlaying] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [error, setError] = useState("");
  const [videoSource, setVideoSource] = useState(femaleVideo);
  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const pending = useRef(false);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const subtitle = isAIPlaying ? (feedback || currentQuestion.question) : "";

  // Reading aloud is optional. The current question is always available as text.
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const video = videoRef.current;
    const utterance = new SpeechSynthesisUtterance(feedback || currentQuestion.question);
    const voice = synth.getVoices().find(v => v.lang.startsWith("en"));
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || "en-US";
    utterance.rate = 0.95;
    const stop = () => {
      video?.pause();
      setIsAIPlaying(false);
    };
    utterance.onstart = () => {
      setVideoSource(/david|mark|alex/i.test(voice?.name || "") ? maleVideo : femaleVideo);
      setIsAIPlaying(true);
    };
    utterance.onend = utterance.onerror = stop;
    const start = setTimeout(() => synth.speak(utterance), 100);
    const limit = setTimeout(() => { synth.cancel(); stop(); }, 30000);
    return () => {
      clearTimeout(start);
      clearTimeout(limit);
      utterance.onstart = utterance.onend = utterance.onerror = null;
      synth.cancel();
      stop();
    };
  }, [currentQuestion, feedback]);

  useEffect(() => {
    if (isAIPlaying) videoRef.current?.play().catch(() => {});
  }, [videoSource, isAIPlaying]);

  useEffect(() => {
    if (feedback || isSubmitting || isAIPlaying || !timeLeft) return;
    const timer = setTimeout(() => setTimeLeft(t => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(timer);
  }, [feedback, isSubmitting, isAIPlaying, timeLeft]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  function stopMic() {
    const mic = recognitionRef.current;
    recognitionRef.current = null;
    if (mic) {
      mic.onresult = mic.onend = mic.onerror = null;
      mic.abort();
    }
    setIsMicOn(false);
  }

  function toggleMic() {
    if (isMicOn) return stopMic();
    if (!Recognition || isAIPlaying) return;
    setError("");
    try {
      const mic = new Recognition();
      mic.lang = "en-US";
      mic.continuous = true;
      mic.onresult = event => {
        const text = Array.from(event.results).slice(event.resultIndex).map(r => r[0].transcript).join(" ");
        setAnswer(prev => (prev + " " + text).trim());
      };
      mic.onerror = () => setError("Microphone unavailable. You can type your answer instead.");
      mic.onend = () => setIsMicOn(false);
      recognitionRef.current = mic;
      mic.start();
      setIsMicOn(true);
    } catch {
      setError("Microphone unavailable. You can type your answer instead.");
    }
  }

  async function submitAnswer() {
    if (pending.current || feedback) return;
    pending.current = true;
    stopMic();
    setIsSubmitting(true);
    setError("");
    try {
      const result = await axios.post(ServerUrl + "/api/interview/submit-answer", {
        interviewId, questionIndex: currentIndex, answer,
        timeTaken: (currentQuestion.timeLimit || 60) - timeLeft,
      }, {withCredentials:true, timeout:90000});
      setFeedback(result.data.feedback || "Response recorded.");
    } catch {
      setError("Could not submit this answer. Your text is still here. Please retry.");
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  }

  const onTimeout = useEffectEvent(submitAnswer);
  useEffect(() => {
    if (timeLeft === 0) onTimeout();
  }, [timeLeft]);

  async function handleNext() {
    if (pending.current) return;
    setError("");
    if (currentIndex + 1 < questions.length) {
      setAnswer("");
      setFeedback("");
      setTimeLeft(questions[currentIndex + 1].timeLimit || 60);
      setCurrentIndex(currentIndex + 1);
      return;
    }
    pending.current = true;
    setIsSubmitting(true);
    try {
      const result = await axios.post(ServerUrl + "/api/interview/finish", {interviewId}, {withCredentials:true,timeout:30000});
      onFinish(result.data);
    } catch {
      setError("Could not load the final report. Please retry.");
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className='min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6'>
      <div className='w-full max-w-350 min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden'>

        {/* video section */}
        <div className='w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-6 border-r border-gray-200'>
          <div className='w-full max-w-md rounded-2xl overflow-hidden shadow-xl'>
            <video
              src={videoSource}
              key={videoSource}
              ref={videoRef}
              muted
              playsInline
              preload="auto"
              className="w-full max-h-40 lg:max-h-96 object-cover"
            />
          </div>

          {/* subtitle */}
          {subtitle && (
            <div className='w-full max-w-md bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm'>
              <p className='text-gray-700 text-sm sm:text-base font-medium text-center leading-relaxed'>{subtitle}</p>
            </div>
          )}


          {/* timer Area */}
          <div className='w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5'>
            <div className='flex justify-between items-center'>
              <span className='text-sm text-gray-500'>
                Interview Status
              </span>
              {isAIPlaying && <span className='text-sm font-semibold text-emerald-600'>
                {isAIPlaying ? "AI Speaking" : ""}
              </span>}
            </div>

            <div className="h-px bg-gray-200"></div>

            <div className='flex justify-center'>

              <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit} />
            </div>

            <div className="h-px bg-gray-200"></div>

            <div className='grid grid-cols-2 gap-6 text-center'>
              <div>
                <span className='text-2xl font-bold text-emerald-600'>{currentIndex + 1}</span>
                <span className='text-xs text-gray-400'> Current question</span>
              </div>

              <div>
                <span className='text-2xl font-bold text-emerald-600'>{questions.length}</span>
                <span className='text-xs text-gray-400'> Total questions</span>
              </div>
            </div>


          </div>
        </div>

        {/* Text section */}

        <div className='flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative'>
          <h2 className='text-xl sm:text-2xl font-bold text-emerald-600 mb-6'>
            Mock interview
          </h2>


          {(<div className='relative mb-6 bg-gray-50 p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm'>
            <p className='text-xs sm:text-sm text-gray-400 mb-2'>
              Question {currentIndex + 1} of {questions.length}
            </p>

            <div className='text-base sm:text-lg font-semibold text-gray-800 leading-relaxed '>{currentQuestion?.question}</div>
          </div>)
          }
          {error && <p role="alert">{error}</p>}
          {!Recognition && <p className="text-gray-400 mb-2">Voice input is unavailable here. Type your answer below.</p>}
          <textarea readOnly={isSubmitting || !!feedback} aria-label="Your answer"
            placeholder="Type your answer here..."
            onChange={(e) => setAnswer(e.target.value)}
            value={answer}
            className="min-h-36 flex-1 bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 transition text-gray-800" />


         {!feedback ? ( <div className='flex items-center gap-4 mt-6'>
            <Motion.button
              aria-label={isMicOn ? "Stop microphone" : "Start microphone"} disabled={!Recognition || isAIPlaying || isSubmitting} onClick={toggleMic}
              whileTap={{ scale: 0.9 }}
              className='w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-black text-white shadow-lg'>
              {isMicOn ? <FaMicrophone size={20} /> : <FaMicrophoneSlash size={20}/>}
            </Motion.button>

            <Motion.button
            onClick={submitAnswer}
            disabled={isSubmitting}
              whileTap={{ scale: 0.95 }}
              className='flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl shadow-lg hover:opacity-90 transition font-semibold disabled:bg-gray-500'>
              {isSubmitting?"Submitting...":"Submit Answer"}

            </Motion.button>

          </div>):(
            <Motion.div
             initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            className='mt-6 bg-emerald-50 border border-emerald-200 p-5 rounded-2xl shadow-sm'>
              <p className='text-emerald-700 font-medium mb-4'>{feedback}</p>

              <button
              disabled={isSubmitting} onClick={handleNext}

               className='w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl shadow-md hover:opacity-90 transition flex items-center justify-center gap-1'>
                {currentIndex + 1 === questions.length ? "View report" : "Next question"} <BsArrowRight size={18}/>
              </button>

            </Motion.div>
          )}
        </div>
      </div>

    </div>
  )
}

export default Step2Interview
