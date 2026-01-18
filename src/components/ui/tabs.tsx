import React from 'react';

export interface TabsProps {
  defaultValue: string;
  className?: string;
  children: React.ReactNode;
}

export const Tabs: React.FC<TabsProps> = ({ 
  defaultValue, 
  className = "", 
  children 
}) => {
  const [activeTab, setActiveTab] = React.useState(defaultValue);

  // Clone children and inject activeTab state
  const childrenWithProps = React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, { 
        activeTab, 
        setActiveTab 
      } as any);
    }
    return child;
  });

  return (
    <div className={className}>
      {childrenWithProps}
    </div>
  );
};

export interface TabsListProps {
  className?: string;
  children: React.ReactNode;
  activeTab?: string;
  setActiveTab?: React.Dispatch<React.SetStateAction<string>>;
}

export const TabsList: React.FC<TabsListProps> = ({ 
  className = "", 
  children,
  activeTab,
  setActiveTab
}) => {
  // Clone children and inject activeTab state
  const childrenWithProps = React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, { 
        activeTab, 
        setActiveTab 
      } as any);
    }
    return child;
  });

  return (
    <div className={`inline-flex items-center justify-center rounded-lg bg-gray-100 p-1 ${className}`}>
      {childrenWithProps}
    </div>
  );
};

export interface TabsTriggerProps {
  value: string;
  children: React.ReactNode;
  activeTab?: string;
  setActiveTab?: React.Dispatch<React.SetStateAction<string>>;
}

export const TabsTrigger: React.FC<TabsTriggerProps> = ({ 
  value, 
  children,
  activeTab,
  setActiveTab
}) => {
  const handleClick = () => {
    if (setActiveTab) {
      setActiveTab(value);
    }
  };

  const isActive = activeTab === value;

  return (
    <button
      type="button"
      className={`px-3 py-1.5 text-sm font-medium transition-all rounded-md ${
        isActive 
          ? 'bg-white text-blue-700 shadow-sm' 
          : 'text-gray-600 hover:text-gray-900'
      }`}
      onClick={handleClick}
    >
      {children}
    </button>
  );
};

export interface TabsContentProps {
  value: string;
  className?: string;
  children: React.ReactNode;
  activeTab?: string;
}

export const TabsContent: React.FC<TabsContentProps> = ({ 
  value, 
  className = "", 
  children,
  activeTab
}) => {
  if (activeTab !== value) {
    return null;
  }

  return (
    <div className={className}>
      {children}
    </div>
  );
}; 