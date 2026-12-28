import React from 'react'
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { motion as Motion } from "motion/react"
import { FcGoogle } from "react-icons/fc";
import { signInWithPopup } from 'firebase/auth';
import { auth, provider } from '../utils/firebase';
import axios from 'axios';
import { ServerUrl } from '../utils/api';
import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setUserData } from '../redux/userSlice';

function Auth({ isModal = false, isModel = false, onClose }) {
    const isInsideModal = isModal || isModel;
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { userData } = useSelector((state) => state.user)
    const [authLoading, setAuthLoading] = useState(false)
    const [authError, setAuthError] = useState("")

    useEffect(() => {
        if (!isInsideModal && userData) {
            navigate("/")
        }
    }, [userData, isInsideModal, navigate])

    const handleGoogleAuth = async () => {
        setAuthLoading(true);
        setAuthError("");
        try {
            if (!auth) throw new Error("Sign-in unavailable")
            const response = await signInWithPopup(auth, provider);
            const user = response.user;
            const idToken = await user.getIdToken();
            const result = await axios.post(ServerUrl + "/api/auth/google", {
                idToken, name: user.displayName || user.email.split("@")[0], email: user.email
            }, { withCredentials: true, timeout: 30000 });
            if (!result.data?._id) throw new Error("Session unavailable");
            dispatch(setUserData(result.data));
            if (onClose) onClose();
            if (!isInsideModal) {
                navigate("/");
            }
        } catch (error) {
            let msg = "Sign-in is unavailable. Try the free practice questions or retry later.";
            if (error.code === "auth/popup-closed-by-user") msg = "Sign-in was cancelled.";
            if (error.code === "auth/popup-blocked") msg = "Allow pop-ups for this site to sign in.";
            if (error.response?.status === 401) msg = "Could not verify your Google account. Try again.";
            setAuthError(msg);
        } finally {
            setAuthLoading(false);
        }
    };

  return (
    <div className={`
      w-full 
      ${isInsideModal ? "py-4" : "min-h-screen bg-gray-50 flex items-center justify-center px-6 py-20"}
    `}>
        <Motion.div
        initial={{opacity:0 , y:-40}} 
        animate={{opacity:1 , y:0}} 
        transition={{duration:0.6}}
        className={`
        w-full 
        ${isInsideModal ? "max-w-md p-8 rounded-3xl" : "max-w-lg p-12 rounded-[32px]"}
        bg-white shadow-2xl border border-gray-200
      `}>
            <div className='flex items-center justify-center gap-3 mb-6'>
                <div className='bg-black text-white p-2 rounded-lg'>
                    <BsRobot size={18}/>

                </div>
                <h2 className='font-semibold text-lg'>InterviewIQ.AI</h2>
            </div>

            <h1 className='text-2xl md:text-3xl font-semibold text-center leading-snug mb-4'>
                Sign in for
                <span className='bg-green-100 text-green-600 px-3 py-1 rounded-full inline-flex items-center gap-2 ml-2'>
                    <IoSparkles size={16}/>
                    AI interviews
                </span>
            </h1>

            <p className='text-gray-500 text-center text-sm md:text-base leading-relaxed mb-6'>
                Sign in to start AI-powered mock interviews, track your progress, and unlock detailed performance insights.
            </p>

            {authError && (
                <div className='mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs sm:text-sm leading-relaxed'>
                    <span className='font-semibold'></span>
                    {authError}
                </div>
            )}

            <div className='space-y-3'>
                <Motion.button
                onClick={handleGoogleAuth}
                disabled={authLoading}
                whileHover={{opacity:0.9 , scale:1.02}}
                whileTap={{opacity:1 , scale:0.98}}
                className='w-full flex items-center justify-center gap-3 py-3.5 bg-black text-white rounded-full shadow-md font-medium disabled:opacity-50 transition cursor-pointer'>
                    <FcGoogle size={20}/>
                    {authLoading ? "Connecting..." : "Continue with Google"}
                </Motion.button>

                <a href="/#practice" className="block text-center text-emerald-600 py-2">Practice without signing in</a>
            </div>
        </Motion.div>
      
    </div>
  )
}

export default Auth
