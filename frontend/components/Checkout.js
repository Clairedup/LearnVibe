import React from 'react';

export default function Checkout({ amountCents }){
  return (
    <div>
      <h3>Checkout</h3>
      <div>Amount: {amountCents}</div>
      <button>Pay</button>
    </div>
  );
}
