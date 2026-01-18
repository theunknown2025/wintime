# Wintime Web App

## Database Migration for Demandes

To create the `demandes` table in Supabase, follow these steps:

1. Log in to your Supabase dashboard
2. Navigate to the SQL Editor
3. Create a new query
4. Copy and paste the SQL from `sql/create_demandes_table.sql`
5. Run the query

## Application Structure

This application allows users to:
- Create an account
- Log in
- Create, view, and manage "demandes" (requests)
- Schedule meetings

## Demandes Module

The demandes module consists of:

- `sql/create_demandes_table.sql`: SQL schema for the demandes table
- `src/utils/demandeService.ts`: Service for handling demande operations
- `src/components/user/demandes/`: Components for the demandes feature
  - `Demandes.tsx`: Main component with tabs
  - `nouvelle-demande/`: Components for creating a new demande
  - `steps/`: Multi-step form components

## Dependencies

The application uses the following dependencies:
- React
- TypeScript
- Tailwind CSS
- Supabase for backend
- date-fns for date handling
- @radix-ui/react-dialog for modals

To install the required dependencies:

```bash
npm install @radix-ui/react-dialog date-fns
``` 