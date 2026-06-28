'use client';

import React, { useState } from 'react';
import Section from '@/components/results/Section';
import { ActorCard, DirectorCard, CountItem } from '@/components/results/Cards';
import PersonModal from '@/components/results/PersonModal';
import { searchPerson } from '@/lib/api';

export default function CrushAndDirectors({
  topDirectors,
  topActors,
}: {
  topDirectors: CountItem[];
  topActors: CountItem[];
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPersonId, setSelectedPersonId] = useState<number | null>(null);
  const [selectedPersonName, setSelectedPersonName] = useState('');
  const [isLoadingPerson, setIsLoadingPerson] = useState(false);

  const handlePersonClick = async (personName: string, role: 'director' | 'actor') => {
    setIsLoadingPerson(true);
    try {
      const result = await searchPerson(personName, role);
      if (result.found && result.person_id) {
        setSelectedPersonId(result.person_id);
        setSelectedPersonName(personName);
        setIsModalOpen(true);
      } else {
        console.error('Person not found:', personName);
      }
    } catch (error) {
      console.error('Error searching for person:', error);
    } finally {
      setIsLoadingPerson(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedPersonId(null);
    setSelectedPersonName('');
  };

  return (
    <>
      <Section
        title="Favorite Directors"
        subtitle={`${topDirectors?.length ?? 0} directors explored`}
        icon="🎬"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {topDirectors?.slice(0, 3).map((d, i) => (
            <DirectorCard
              key={d.name}
              director={d}
              rank={i + 1}
              onClick={() => handlePersonClick(d.name, 'director')}
            />
          ))}
        </div>
      </Section>

      {topActors && topActors.length > 0 && (
        <Section title="Your On-Screen Crush" subtitle="Top actors you couldn't get enough of">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            <ActorCard
              actor={topActors[0]}
              rank={1}
              variant="main"
              topCount={topActors[0].count}
              onClick={() => handlePersonClick(topActors[0].name, 'actor')}
            />
            <div className="space-y-3 lg:space-y-4">
              {topActors.slice(1, 3).map((actor, index) => (
                <ActorCard
                  key={`${actor.name}-${index}`}
                  actor={actor}
                  rank={index + 2}
                  variant="small"
                  topCount={topActors[0].count}
                  onClick={() => handlePersonClick(actor.name, 'actor')}
                />
              ))}
            </div>
          </div>
        </Section>
      )}

      <PersonModal
        personId={selectedPersonId}
        personName={selectedPersonName}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </>
  );
}


