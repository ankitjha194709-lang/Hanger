import React from 'react';

// A simple generic page component generator to quickly scaffold all requested routes
const PagePlaceholder = ({ title, description, icon }) => (
  <div className="h-full flex flex-col pr-2 pb-6">
    <div className="mb-6">
      <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
        {icon && <span className="text-blue-500">{icon}</span>}
        {title}
      </h2>
      <p className="text-gray-400 mt-1 text-sm">{description}</p>
    </div>
    
    <div className="flex-1 rounded-[var(--card-radius)] border border-white/5 bg-[#12151C] p-8 flex items-center justify-center relative overflow-hidden group">
      <div className="text-center z-10">
        <div className="w-12 h-12 rounded-[var(--button-radius)] bg-[#0B0E14] border border-white/5 mx-auto flex items-center justify-center mb-4 text-gray-500">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-gray-200">{title} Content Area</h3>
        <p className="text-sm text-gray-500 mt-1">This module is under construction.</p>
      </div>
    </div>
  </div>
);

import DashboardPage from './Dashboard';
export const Dashboard = DashboardPage;
import FareSearchPage from './FareSearch';
export const FareSearch = FareSearchPage;
import QuotationsPage from './Quotations';
export const Quotations = QuotationsPage;
import BookingsPage from './Bookings';
export const Bookings = BookingsPage;

import CustomersPage from './Customers';
import CustomerProfilePage from './CustomerProfile';

export const Customers = CustomersPage;
export const CustomerProfile = CustomerProfilePage;

import InboxPage from './Inbox';
export const Inbox = InboxPage;

import TeamHubPage from './TeamHub';
export const TeamHub = TeamHubPage;

import AnalyticsPage from './Analytics';
export const Analytics = AnalyticsPage;

import SettingsPage from './Settings';
export const Settings = SettingsPage;

import InvoicesPage from './Invoices';
export const Invoices = InvoicesPage;

export const Agents = () => <PagePlaceholder title="Agent Management"description="Manage sub-agents, permissions, and commission structures."/>;

import CallingPage from './Calling';
export const Calling = CallingPage;

import SabreTerminalPage from './SabreTerminal';
export const SabreTerminal = SabreTerminalPage;

import DeskCommsPage from './DeskComms';
export const DeskComms = DeskCommsPage;

import FeedPage from './Feed';
export const Feed = FeedPage;
