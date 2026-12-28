import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from "axios"
import { ServerUrl } from '../utils/api';
import Step3Report from '../components/Step3Report';
function InterviewReport() {
  const [failed,setFailed] = useState(false)
  const {id} = useParams()
  const [report,setReport] = useState(null);
   
  useEffect(()=>{
    const fetchReport = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/interview/report/" + id , {withCredentials:true,timeout:20000})


        setReport(result.data)
      } catch {
        setFailed(true)
      }
    }

    fetchReport()
  },[id])


    if (failed) return <main className="p-8 text-center"><p role="alert">This report could not be loaded.</p><a href="/history">Return to history</a></main>
    if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">
          Loading Report...
        </p>
      </div>
    );
  }

  return <Step3Report report={report}/>
}

export default InterviewReport
