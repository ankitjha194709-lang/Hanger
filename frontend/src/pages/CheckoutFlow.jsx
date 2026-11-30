import React, { useState } from 'react';
import { Button, TicketCard, MonoLabel, SectionTitle, StatusPill } from '../components/hanger/ui';
import { currency } from '../lib/hanger';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useWorkflow } from '../context/WorkflowContext';

const inputCls = 'rounded-md border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/30 placeholder:text-muted-foreground';

function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1.5 w-full">
      <MonoLabel>{label}</MonoLabel>
      {children}
    </label>
  );
}

export default function CheckoutFlow({ fare, passengerCount, onBack, onComplete }) {
  const { activeCustomer } = useWorkflow();
  const [step, setStep] = useState('passengers'); // passengers, payment, ticketed, failed
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);

  // Form State
  const initialPassengers = Array.from({ length: passengerCount }).map((_, i) => {
    if (i === 0 && activeCustomer) {
      const parts = activeCustomer.name ? activeCustomer.name.split(' ') : [];
      return {
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || '',
        dob: '',
        gender: 'M',
        passportNumber: '',
        passportExpiry: '',
        nationality: '',
        frequentFlyer: ''
      };
    }
    return {
      firstName: '',
      lastName: '',
      dob: '',
      gender: 'M',
      passportNumber: '',
      passportExpiry: '',
      nationality: '',
      frequentFlyer: ''
    };
  });
  const [passengers, setPassengers] = useState(initialPassengers);

  const [paymentDetails, setPaymentDetails] = useState({
    cardNumber: '',
    expiry: '',
    cvc: ''
  });

  const updatePassenger = (index, field, value) => {
    setPassengers(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:5000/api/booking/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offer: fare, passengers })
      });
      const data = await res.json();
      if (data.success) {
        setBooking(data.data);
        setStep('payment');
      } else {
        setError(data.error || 'Booking creation failed');
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handlePayAndTicket = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // 1. Pay
      const payRes = await fetch('http://localhost:5000/api/booking/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id, paymentDetails })
      });
      const payData = await payRes.json();
      if (!payData.success) throw new Error(payData.error || 'Payment failed');

      // 2. Ticket
      const ticketRes = await fetch('http://localhost:5000/api/booking/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id })
      });
      const ticketData = await ticketRes.json();
      if (ticketData.success) {
        setBooking(ticketData.data);
        setStep('ticketed');
        
        // Add customer to directory if not already there
        if (activeCustomer && (activeCustomer.email || activeCustomer.phone)) {
          try {
            await fetch('http://localhost:5000/api/customers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: activeCustomer.name || (passengers[0]?.firstName + ' ' + passengers[0]?.lastName),
                email: activeCustomer.email || '',
                phone: activeCustomer.phone || '',
                location: 'Added from Booking'
              })
            });
          } catch(e) {
            console.error('Failed to add customer', e);
          }
        }

        onComplete && onComplete(ticketData.data);
      } else {
        throw new Error(ticketData.error || 'Ticketing failed');
      }
    } catch (err) {
      setError(err.message);
      setStep('failed');
    }
    setLoading(false);
  };

  if (step === 'ticketed') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <CheckCircle2 className="size-16 text-success mb-4" />
        <h2 className="text-2xl font-bold mb-2">Booking Ticketed!</h2>
        <p className="text-muted-foreground mb-6">PNR: {booking?.bookingRef}</p>
        <Button variant="primary" onClick={onBack}>Return to Search</Button>
      </div>
    );
  }

  if (step === 'failed') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <h2 className="text-2xl font-bold mb-2 text-destructive">Booking Failed</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button variant="secondary" onClick={() => setStep('passengers')}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="max-w-[800px] mx-auto pb-12">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="size-4" /> Back to Search
      </button>

      <div className="mb-8 flex items-center justify-between">
        <SectionTitle>Complete Booking</SectionTitle>
        <StatusPill status={step === 'passengers' ? 'Price Confirmed' : 'Booking Held'} />
      </div>

      <TicketCard className="mb-6 bg-muted/20">
        <div className="p-4 flex items-center justify-between">
          <div>
            <div className="font-bold">{fare.airline} - {fare.flightNumber}</div>
            <div className="text-sm text-muted-foreground">{fare.route} • {fare.departureTime} - {fare.arrivalTime}</div>
          </div>
          <div className="text-xl font-bold tabular-nums">
            {currency(fare.price)}
          </div>
        </div>
      </TicketCard>

      {error && (
        <div className="bg-destructive/10 border border-destructive text-destructive text-sm p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      {step === 'passengers' && (
        <form onSubmit={handleBook} className="flex flex-col gap-6">
          {passengers.map((p, i) => (
            <TicketCard key={i} className="p-6">
              <h3 className="font-bold mb-4 border-b border-border pb-2">Passenger {i + 1}</h3>
              <div className="grid grid-cols-2 gap-4">
                <Field label="First Name">
                  <input required value={p.firstName} onChange={e => updatePassenger(i, 'firstName', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Last Name">
                  <input required value={p.lastName} onChange={e => updatePassenger(i, 'lastName', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Date of Birth">
                  <input required type="date" value={p.dob} onChange={e => updatePassenger(i, 'dob', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Gender">
                  <select value={p.gender} onChange={e => updatePassenger(i, 'gender', e.target.value)} className={inputCls}>
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                  </select>
                </Field>
                <Field label="Passport Number">
                  <input required value={p.passportNumber} onChange={e => updatePassenger(i, 'passportNumber', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Passport Expiry">
                  <input required type="date" value={p.passportExpiry} onChange={e => updatePassenger(i, 'passportExpiry', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Nationality">
                  <input required value={p.nationality} onChange={e => updatePassenger(i, 'nationality', e.target.value)} className={inputCls} placeholder="e.g. US" />
                </Field>
                <Field label="Frequent Flyer (Optional)">
                  <input value={p.frequentFlyer} onChange={e => updatePassenger(i, 'frequentFlyer', e.target.value)} className={inputCls} />
                </Field>
              </div>
            </TicketCard>
          ))}
          <Button variant="primary" type="submit" className="py-4 font-bold uppercase" disabled={loading}>
            {loading ? 'Holding Booking...' : 'Hold Booking & Continue'}
          </Button>
        </form>
      )}

      {step === 'payment' && (
        <form onSubmit={handlePayAndTicket} className="flex flex-col gap-6">
          <TicketCard className="p-6">
            <h3 className="font-bold mb-4 border-b border-border pb-2">Payment Details</h3>
            <p className="text-sm text-muted-foreground mb-4">Please enter your payment details. You will be charged {currency(fare.price)}.</p>
            <div className="grid grid-cols-1 gap-4">
              <Field label="Card Number">
                <input required value={paymentDetails.cardNumber} onChange={e => setPaymentDetails({ ...paymentDetails, cardNumber: e.target.value })} className={inputCls} placeholder="0000 0000 0000 0000" />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Expiry (MM/YY)">
                  <input required value={paymentDetails.expiry} onChange={e => setPaymentDetails({ ...paymentDetails, expiry: e.target.value })} className={inputCls} placeholder="MM/YY" />
                </Field>
                <Field label="CVC">
                  <input required value={paymentDetails.cvc} onChange={e => setPaymentDetails({ ...paymentDetails, cvc: e.target.value })} className={inputCls} placeholder="123" />
                </Field>
              </div>
            </div>
          </TicketCard>
          <Button variant="primary" type="submit" className="py-4 font-bold uppercase" disabled={loading}>
            {loading ? 'Processing...' : `Pay ${currency(fare.price)} & Issue Ticket`}
          </Button>
        </form>
      )}
    </div>
  );
}
