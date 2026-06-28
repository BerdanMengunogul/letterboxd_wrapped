'use client';

import { useEffect } from 'react';

export default function TestPage() {
  useEffect(() => {
    const sampleData = {
      "task_id": null,
      "username": "watchthemengo",
      "source": "scrape",
      "timestamp": "2026-06-24T13-46-02Z",
      "ok": true,
      "sinefil_meter": {
        "score": 67,
        "type": "Eclectic Viewer",
        "description": "A healthy mix of mainstream hits and off-the-beaten-path picks."
      },
      "stats": {
        "total_films": 144,
        "average_rating": 3.8,
        "days_watched": 127,
        "top_languages": [
          { "language": "en", "count": 98 },
          { "language": "ja", "count": 12 },
          { "language": "fr", "count": 8 }
        ],
        "top_directors": [
          { "name": "Christopher Nolan", "count": 5, "avg_rating": 4.4, "profile_path": "/lxSryRNV3F7s9r8vIW0hBqSzT1w.jpg" },
          { "name": "Denis Villeneuve", "count": 4, "avg_rating": 4.3, "profile_path": "/1ERfCPSfJL6Q8Y7Eo3pDPG7r0x9.jpg" },
          { "name": "Paul Thomas Anderson", "count": 3, "avg_rating": 4.1, "profile_path": "/hvVQxpRPz7xhR8VqlV6kLEScI9s.jpg" }
        ],
        "top_genres": [
          { "name": "Action", "count": 42 },
          { "name": "Drama", "count": 38 },
          { "name": "Sci-Fi", "count": 35 }
        ],
        "top_actors": [
          { "name": "Tom Cruise", "count": 6, "avg_rating": 4.0 },
          { "name": "Cillian Murphy", "count": 5, "avg_rating": 4.2 }
        ],
        "decades": [
          { "decade": "2020", "count": 48 },
          { "decade": "2010", "count": 52 },
          { "decade": "2000", "count": 28 }
        ],
        "average_runtime": 128,
        "review_analysis": {
          "total_reviews": 42,
          "reviews": []
        }
      },
      "all_films": [
        {
          "_index": 0,
          "title": "Oppenheimer",
          "director": "Christopher Nolan",
          "year": 2023,
          "rating": 5.0,
          "runtime": 180,
          "language": "en",
          "poster_path": "/8Gxv8gSFCU0XGDykEGClnuSzesJ.jpg",
          "genres": ["Drama", "History"],
          "release_year": 2023
        },
        {
          "_index": 1,
          "title": "Dune: Part Two",
          "director": "Denis Villeneuve",
          "year": 2024,
          "rating": 4.5,
          "runtime": 166,
          "language": "en",
          "poster_path": "/1pdfLvkbY9ohJlCjQELA6U9y2b2.jpg",
          "genres": ["Sci-Fi", "Action"],
          "release_year": 2024
        },
        {
          "_index": 2,
          "title": "Lolita",
          "director": "Stanley Kubrick",
          "year": 1962,
          "rating": 1.0,
          "runtime": 152,
          "language": "en",
          "poster_path": "/4w1IraS6BreMVFLIBKznqwdfklI.jpg",
          "genres": ["Drama"],
          "release_year": 1962
        },
        { "_index": 3, "title": "Barbie", "director": "Greta Gerwig", "year": 2023, "rating": 4.2, "runtime": 114, "language": "en", "poster_path": "/iuFNMS8U5cb6xn0JlBaWcWZi0C3.jpg", "genres": ["Comedy", "Fantasy"], "release_year": 2023 },
        { "_index": 4, "title": "Killers of the Flower Moon", "director": "Martin Scorsese", "year": 2023, "rating": 4.8, "runtime": 206, "language": "en", "poster_path": "/DKZrMFCYrSI1YkXWDjDdWsmG8UU.jpg", "genres": ["Drama", "History"], "release_year": 2023 },
        { "_index": 5, "title": "The Zone of Interest", "director": "Jonathan Glazer", "year": 2023, "rating": 4.6, "runtime": 105, "language": "en", "poster_path": "/1R8CxaOkb8U8F5eFUJEPEJQdxG0.jpg", "genres": ["Drama", "History"], "release_year": 2023 },
        { "_index": 6, "title": "Past Lives", "director": "Celine Song", "year": 2023, "rating": 4.7, "runtime": 113, "language": "en", "poster_path": "/lHN1ILcP7BuhfwW1MwqmmuPFNpG.jpg", "genres": ["Drama", "Romance"], "release_year": 2023 },
        { "_index": 7, "title": "Maestro", "director": "Bradley Cooper", "year": 2023, "rating": 4.1, "runtime": 159, "language": "en", "poster_path": "/pNmVOXWrz8pJMzJSl5QKjhBIwJl.jpg", "genres": ["Drama", "Music"], "release_year": 2023 },
        { "_index": 8, "title": "The Iron Claw", "director": "Sean Durkin", "year": 2023, "rating": 4.4, "runtime": 153, "language": "en", "poster_path": "/4pjQhqZvYVEIQVKYxplxlTU96JS.jpg", "genres": ["Drama"], "release_year": 2023 },
        { "_index": 9, "title": "American Fiction", "director": "Cord Jefferson", "year": 2023, "rating": 4.3, "runtime": 117, "language": "en", "poster_path": "/A4jRE3Y0lMKvmXhvQU5HF3iKMCJ.jpg", "genres": ["Comedy", "Drama"], "release_year": 2023 },
        { "_index": 10, "title": "Interstellar", "director": "Christopher Nolan", "year": 2014, "rating": 4.9, "runtime": 169, "language": "en", "poster_path": "/gEU2QniE6E77NI6lCu244gwI5d3.jpg", "genres": ["Sci-Fi", "Drama"], "release_year": 2014 },
        { "_index": 11, "title": "The Dark Knight", "director": "Christopher Nolan", "year": 2008, "rating": 4.8, "runtime": 152, "language": "en", "poster_path": "/1BIj82GPZLSjPzLW6p34nc2P0vh.jpg", "genres": ["Action", "Drama"], "release_year": 2008 },
        { "_index": 12, "title": "Inception", "director": "Christopher Nolan", "year": 2010, "rating": 4.7, "runtime": 148, "language": "en", "poster_path": "/9gk7adHYeDMSBiMVSsts215T91a.jpg", "genres": ["Sci-Fi", "Action"], "release_year": 2010 },
        { "_index": 13, "title": "Dunkirk", "director": "Christopher Nolan", "year": 2017, "rating": 4.4, "runtime": 107, "language": "en", "poster_path": "/fudEG1VAN3iNRDzs4W4c4IK5eXs.jpg", "genres": ["War", "Drama"], "release_year": 2017 },
        { "_index": 14, "title": "Tenet", "director": "Christopher Nolan", "year": 2020, "rating": 3.8, "runtime": 150, "language": "en", "poster_path": "/K3la3zuUqxEgC4MftzDZPFJg6s3.jpg", "genres": ["Sci-Fi", "Action"], "release_year": 2020 },
        { "_index": 15, "title": "The Prestige", "director": "Christopher Nolan", "year": 2006, "rating": 4.6, "runtime": 130, "language": "en", "poster_path": "/7BqKxnN2MxqFvKcN43X6K2YT6Zf.jpg", "genres": ["Mystery", "Drama"], "release_year": 2006 },
        { "_index": 16, "title": "Blade Runner 2049", "director": "Denis Villeneuve", "year": 2017, "rating": 4.5, "runtime": 164, "language": "en", "poster_path": "/gajva2L0rzc0byPsy2gQaxAXA5c.jpg", "genres": ["Sci-Fi", "Drama"], "release_year": 2017 },
        { "_index": 17, "title": "Sicario", "director": "Denis Villeneuve", "year": 2015, "rating": 4.2, "runtime": 131, "language": "en", "poster_path": "/iJiIlKzwDl9h9xZYAY2yOO8V2PR.jpg", "genres": ["Drama", "Thriller"], "release_year": 2015 },
        { "_index": 18, "title": "The Hunger Games", "director": "Gary Ross", "year": 2012, "rating": 3.7, "runtime": 142, "language": "en", "poster_path": "/a3kMZaJBjU8lZfuC0ELVl8GGqLt.jpg", "genres": ["Sci-Fi", "Action"], "release_year": 2012 },
        { "_index": 19, "title": "Pulp Fiction", "director": "Quentin Tarantino", "year": 1994, "rating": 4.8, "runtime": 154, "language": "en", "poster_path": "/dM2w364MScsjFjitQunsLmZK2d0.jpg", "genres": ["Crime", "Drama"], "release_year": 1994 },
        { "_index": 20, "title": "The Godfather", "director": "Francis Ford Coppola", "year": 1972, "rating": 5.0, "runtime": 175, "language": "en", "poster_path": "/3bhkrj58Vtu7enYsRolD1fZM3c5.jpg", "genres": ["Drama", "Crime"], "release_year": 1972 }
      ],
      "rated_films": [
        {
          "_index": 0,
          "title": "Oppenheimer",
          "your_rating": 5.0,
          "average_rating": 8.1
        },
        {
          "_index": 2,
          "title": "Lolita",
          "your_rating": 1.0,
          "average_rating": 7.3,
          "rating": 1.0
        }
      ],
      "rating_outliers": {
        "higher": [
          {
            "_index": 2,
            "title": "Lolita",
            "your_rating": 1.0,
            "average_rating": 7.3,
            "director": "Stanley Kubrick",
            "runtime": 152,
            "language": "en",
            "review": null
          }
        ],
        "lower": [
          {
            "_index": 1,
            "title": "Dune: Part Two",
            "your_rating": 4.5,
            "average_rating": 7.9,
            "director": "Denis Villeneuve",
            "runtime": 166,
            "language": "en",
            "review": "Too long but visually stunning"
          }
        ]
      }
    };

    sessionStorage.setItem('letterboxdStats', JSON.stringify(sampleData));
    window.location.href = '/results';
  }, []);

  return (
    <div style={{ padding: '40px', fontFamily: 'monospace', textAlign: 'center' }}>
      <p>Loading test data...</p>
    </div>
  );
}
