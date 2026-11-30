import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './ui';

export default function EditCustomerModal({ isOpen, onClose, onSuccess, customer }) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    whatsapp: '',
    passport_number: '',
    nationality: '',
    dob: '',
    home_city: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        phone: customer.phone || '',
        email: customer.email || '',
        whatsapp: customer.whatsapp || '',
        passport_number: customer.passport_number || '',
        nationality: customer.nationality || '',
        dob: customer.dob || '',
        home_city: customer.home_city || ''
      });
    }
  }, [customer]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`http://localhost:5000/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to edit customer');
      }
      
      onSuccess(data.customer);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <h2 className="text-xl font-semibold text-foreground">Edit Customer</h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full text-muted-foreground transition-colors"><X size={20} /></button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {error && <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-md">{error}</div>}
          
          <form id="edit-customer-form" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Full Name *</label>
              <input required name="name" value={formData.name} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Phone</label>
              <input name="phone" value={formData.phone} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">WhatsApp</label>
              <input name="whatsapp" value={formData.whatsapp} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Passport Number</label>
              <input name="passport_number" value={formData.passport_number} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Nationality</label>
              <input name="nationality" value={formData.nationality} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Date of Birth</label>
              <input type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none [color-scheme:dark]" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Home City</label>
              <input name="home_city" value={formData.home_city} onChange={handleChange} className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/50 outline-none" />
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
          <Button variant="primary" form="edit-customer-form" type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  );
}
