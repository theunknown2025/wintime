import React from 'react';

// Table
export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  children: React.ReactNode;
}

export const Table: React.FC<TableProps> = ({ 
  className = "", 
  children,
  ...props 
}) => {
  return (
    <table 
      className={`w-full caption-bottom text-sm ${className}`}
      {...props}
    >
      {children}
    </table>
  );
};

// TableHeader
export interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode;
}

export const TableHeader: React.FC<TableHeaderProps> = ({ 
  className = "", 
  children,
  ...props 
}) => {
  return (
    <thead 
      className={`[&_tr]:border-b ${className}`}
      {...props}
    >
      {children}
    </thead>
  );
};

// TableBody
export interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode;
}

export const TableBody: React.FC<TableBodyProps> = ({ 
  className = "", 
  children,
  ...props 
}) => {
  return (
    <tbody 
      className={`[&_tr:last-child]:border-0 ${className}`}
      {...props}
    >
      {children}
    </tbody>
  );
};

// TableRow
export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  children: React.ReactNode;
}

export const TableRow: React.FC<TableRowProps> = ({ 
  className = "", 
  children,
  ...props 
}) => {
  return (
    <tr 
      className={`border-b transition-colors hover:bg-gray-50/50 data-[state=selected]:bg-gray-50 ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
};

// TableHead
export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  children?: React.ReactNode;
}

export const TableHead: React.FC<TableHeadProps> = ({ 
  className = "", 
  children,
  ...props 
}) => {
  return (
    <th 
      className={`h-12 px-4 text-left align-middle font-medium text-gray-500 [&:has([role=checkbox])]:pr-0 ${className}`}
      {...props}
    >
      {children}
    </th>
  );
};

// TableCell
export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  children?: React.ReactNode;
}

export const TableCell: React.FC<TableCellProps> = ({ 
  className = "", 
  children,
  ...props 
}) => {
  return (
    <td 
      className={`p-4 align-middle [&:has([role=checkbox])]:pr-0 ${className}`}
      {...props}
    >
      {children}
    </td>
  );
}; 