import React, { useEffect, useState } from 'react';

export default function SimilaritiesAdmin(){
  const [items, setItems] = useState([]);
  useEffect(()=>{
    fetch('/api/v1/admin/similarities').then(r => r.json()).then(j=> setItems(j.data || []));
  },[]);
  return (
    <div>
      <h1>Similarity Review</h1>
      <ul>
        {items.map(s => (
          <li key={s.id}>{s.contentAId} ↔ {s.contentBId} — score: {s.score} — reviewed: {String(s.reviewed)}</li>
        ))}
      </ul>
    </div>
  );
}
