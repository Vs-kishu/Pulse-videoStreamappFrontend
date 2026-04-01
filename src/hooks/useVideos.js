import { useState, useEffect, useCallback } from 'react'
import { videosAPI } from '../services/api'
import { getSocket } from '../services/socket'

export const useVideos = (params = {}) => {
  const [videos, setVideos] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await videosAPI.list(params)
      setVideos(res.data.data)
      setPagination(res.data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load videos')
    } finally {
      setLoading(false)
    }
  }, [JSON.stringify(params)])

  useEffect(() => { fetchVideos() }, [fetchVideos])

  // Listen for real-time processing updates
  useEffect(() => {
    const socket = getSocket()

    const handleProgress = ({ videoId, stage, label, progress }) => {
      setVideos(prev => prev.map(v =>
        v._id === videoId
          ? { ...v, processingProgress: progress, processingStage: stage, status: 'processing' }
          : v
      ))
    }

    const handleComplete = ({ videoId, sensitivity }) => {
      setVideos(prev => prev.map(v =>
        v._id === videoId
          ? { ...v, status: 'completed', processingProgress: 100, streamReady: true, sensitivity }
          : v
      ))
    }

    const handleError = ({ videoId, error }) => {
      setVideos(prev => prev.map(v =>
        v._id === videoId ? { ...v, status: 'failed', errorMessage: error } : v
      ))
    }

    socket.on('processing:progress', handleProgress)
    socket.on('processing:complete', handleComplete)
    socket.on('processing:error', handleError)

    return () => {
      socket.off('processing:progress', handleProgress)
      socket.off('processing:complete', handleComplete)
      socket.off('processing:error', handleError)
    }
  }, [])

  return { videos, pagination, loading, error, refetch: fetchVideos }
}

export const useVideoStats = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    videosAPI.stats()
      .then(res => setStats(res.data.stats))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return { stats, loading }
}