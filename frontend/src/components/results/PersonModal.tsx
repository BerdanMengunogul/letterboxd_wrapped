'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import { getPersonDetails } from '@/lib/api';
import { getTmdbImageUrl } from '@/lib/analytics';

interface PersonModalProps {
  personId: number | null;
  personName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface FilmCredit {
  id: number;
  title: string;
  character?: string;
  job?: string;
  release_date?: string;
  vote_average?: number;
  poster_path?: string;
}

interface PersonData {
  id: number;
  name: string;
  biography: string;
  birthday?: string;
  deathday?: string;
  known_for_department: string;
  place_of_birth?: string;
  profile_path?: string;
  popularity: number;
  imdb_id?: string;
  also_known_as?: string[];
  filmography?: {
    cast?: FilmCredit[];
    crew?: FilmCredit[];
  };
}

export default function PersonModal({ personId, personName, isOpen, onClose }: PersonModalProps) {
  const [data, setData] = useState<PersonData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'cast' | 'crew'>('cast');

  useEffect(() => {
    if (!isOpen || !personId) {
      setData(null);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await getPersonDetails(personId);
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load person details');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isOpen, personId]);

  const handleBackgroundClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleBackgroundClick}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-700"
        >
          {/* Header */}
          <div className="sticky top-0 bg-slate-800/95 backdrop-blur-sm border-b border-slate-700 p-4 md:p-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white truncate">{personName}</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X size={24} className="text-slate-300" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 md:p-6">
            {loading ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" />
              </div>
            ) : error ? (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-200">
                {error}
              </div>
            ) : data ? (
              <div className="space-y-6">
                {/* Profile Section */}
                <div className="flex gap-6">
                  <div className="flex-shrink-0">
                    {data.profile_path ? (
                      <Image
                        src={getTmdbImageUrl(data.profile_path) || ''}
                        alt={data.name}
                        width={150}
                        height={225}
                        className="rounded-lg object-cover w-[120px] h-[180px] md:w-[150px] md:h-[225px]"
                      />
                    ) : (
                      <div className="w-[120px] h-[180px] md:w-[150px] md:h-[225px] rounded-lg bg-slate-700 flex items-center justify-center">
                        <span className="text-slate-400 text-sm">No image</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-slate-400 uppercase tracking-wide">Known For</p>
                        <p className="text-lg font-semibold text-white">{data.known_for_department}</p>
                      </div>
                      {data.place_of_birth && (
                        <div>
                          <p className="text-sm text-slate-400 uppercase tracking-wide">Place of Birth</p>
                          <p className="text-white">{data.place_of_birth}</p>
                        </div>
                      )}
                      {data.birthday && (
                        <div>
                          <p className="text-sm text-slate-400 uppercase tracking-wide">Birthday</p>
                          <p className="text-white">{new Date(data.birthday).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                        </div>
                      )}
                      {data.popularity && (
                        <div>
                          <p className="text-sm text-slate-400 uppercase tracking-wide">Popularity</p>
                          <p className="text-white">{data.popularity.toFixed(1)}</p>
                        </div>
                      )}
                      {data.imdb_id && (
                        <a
                          href={`https://www.imdb.com/name/${data.imdb_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-pink-400 hover:text-pink-300 transition-colors"
                        >
                          View on IMDb
                          <ExternalLink size={16} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Biography */}
                {data.biography && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">Biography</h3>
                    <p className="text-slate-300 text-sm leading-relaxed">{data.biography}</p>
                  </div>
                )}

                {/* Filmography */}
                {(data.filmography?.cast?.length || data.filmography?.crew?.length) ? (
                  <div>
                    <div className="flex gap-2 mb-4">
                      {data.filmography?.cast?.length ? (
                        <button
                          onClick={() => setActiveTab('cast')}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                            activeTab === 'cast'
                              ? 'bg-pink-500 text-white'
                              : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          As Actor ({data.filmography.cast.length})
                        </button>
                      ) : null}
                      {data.filmography?.crew?.length ? (
                        <button
                          onClick={() => setActiveTab('crew')}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                            activeTab === 'crew'
                              ? 'bg-cyan-500 text-white'
                              : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          As {data.known_for_department === 'Directing' ? 'Director' : 'Crew'} ({data.filmography.crew.length})
                        </button>
                      ) : null}
                    </div>

                    {activeTab === 'cast' && data.filmography?.cast?.length ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {data.filmography.cast.map((film) => (
                          <div key={`${film.id}-cast`} className="group cursor-pointer">
                            {film.poster_path ? (
                              <div className="relative overflow-hidden rounded-lg mb-2">
                                <Image
                                  src={getTmdbImageUrl(film.poster_path) || ''}
                                  alt={film.title}
                                  width={100}
                                  height={150}
                                  className="w-full h-auto object-cover group-hover:scale-110 transition-transform duration-200"
                                />
                                {film.vote_average && (
                                  <div className="absolute top-2 right-2 bg-yellow-500 text-yellow-900 text-xs font-bold px-2 py-1 rounded">
                                    {film.vote_average.toFixed(1)}
                                  </div>
                                )}
                              </div>
                            ) : null}
                            <p className="text-xs md:text-sm font-medium text-white line-clamp-2">{film.title}</p>
                            {film.character && (
                              <p className="text-xs text-slate-400 line-clamp-1">as {film.character}</p>
                            )}
                            {film.release_date && (
                              <p className="text-xs text-slate-500">{new Date(film.release_date).getFullYear()}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {activeTab === 'crew' && data.filmography?.crew?.length ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {data.filmography.crew.map((film) => (
                          <div key={`${film.id}-crew`} className="group cursor-pointer">
                            {film.poster_path ? (
                              <div className="relative overflow-hidden rounded-lg mb-2">
                                <Image
                                  src={getTmdbImageUrl(film.poster_path) || ''}
                                  alt={film.title}
                                  width={100}
                                  height={150}
                                  className="w-full h-auto object-cover group-hover:scale-110 transition-transform duration-200"
                                />
                                {film.vote_average && (
                                  <div className="absolute top-2 right-2 bg-yellow-500 text-yellow-900 text-xs font-bold px-2 py-1 rounded">
                                    {film.vote_average.toFixed(1)}
                                  </div>
                                )}
                              </div>
                            ) : null}
                            <p className="text-xs md:text-sm font-medium text-white line-clamp-2">{film.title}</p>
                            {film.job && (
                              <p className="text-xs text-slate-400 line-clamp-1">{film.job}</p>
                            )}
                            {film.release_date && (
                              <p className="text-xs text-slate-500">{new Date(film.release_date).getFullYear()}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
