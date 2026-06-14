import React from 'react';
import { Sidebar } from './Sidebar.jsx';
import { Header } from './Header.jsx';

export const Layout = ({ children, title }) => {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar - fixed left */}
      <Sidebar />

      {/* Main Content Area - scrolled */}
      <div className="flex-1 flex flex-col pl-64 min-w-0">
        <Header title={title} />
        <main className="flex-grow p-8 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
};
export default Layout;
