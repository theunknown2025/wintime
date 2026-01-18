import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Box, Button, FormControl, Grid, TextField, Typography, Radio, RadioGroup, FormControlLabel, Paper, InputAdornment } from '@mui/material';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LanguageIcon from '@mui/icons-material/Language';
import EngineeringIcon from '@mui/icons-material/Engineering';
import ApartmentIcon from '@mui/icons-material/Apartment';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import SchoolIcon from '@mui/icons-material/School';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';

import { SecteurActivite, getSecteurActivite, saveSecteurActivite } from '../../services/secteurActiviteService';
import { useAuth } from '../../contexts/AuthContext';
import { updateDemandeProgress } from '../../services/demandeService';
import LoadingButton from '../shared/LoadingButton';

interface SecteurActiviteFormProps {
  demandeId: string;
  currentStep: number;
  totalSteps: number;
  onComplete: () => void;
  onPrevious: () => void;
}

const secteurOptions = [
  { value: 'ecommerce', label: 'E-commerce', icon: <StorefrontIcon /> },
  { value: 'import_export', label: 'Import & Export', icon: <LanguageIcon /> },
  { value: 'construction', label: 'Construction / BTP', icon: <EngineeringIcon /> },
  { value: 'immobilier', label: 'Immobilier', icon: <ApartmentIcon /> },
  { value: 'sante', label: 'Santé', icon: <HealthAndSafetyIcon /> },
  { value: 'restauration', label: 'Restauration', icon: <RestaurantIcon /> },
  { value: 'formation', label: 'Formation / Education', icon: <SchoolIcon /> },
  { value: 'autres', label: 'Autres', icon: <MoreHorizIcon /> },
];

const SecteurActiviteForm: React.FC<SecteurActiviteFormProps> = ({
  demandeId,
  currentStep,
  totalSteps,
  onComplete,
  onPrevious
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<{
    secteur: string;
    autre_secteur: string;
    description: string;
  }>({
    secteur: '',
    autre_secteur: '',
    description: '',
  });
  const [errors, setErrors] = useState<{
    secteur?: string;
    autre_secteur?: string;
    description?: string;
  }>({});

  // Load existing data if available
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await getSecteurActivite(demandeId);
        if (data) {
          setFormData({
            secteur: data.secteur,
            autre_secteur: data.autre_secteur || '',
            description: data.description,
          });
        }
      } catch (error) {
        console.error('Error loading secteur d\'activité data:', error);
      }
    };

    loadData();
  }, [demandeId]);

  const validateForm = () => {
    const newErrors: { secteur?: string; autre_secteur?: string; description?: string } = {};
    
    if (!formData.secteur) {
      newErrors.secteur = 'Veuillez sélectionner un secteur d\'activité';
    }
    
    if (formData.secteur === 'autres' && !formData.autre_secteur) {
      newErrors.autre_secteur = 'Veuillez préciser votre secteur d\'activité';
    }
    
    if (!formData.description || formData.description.length < 10) {
      newErrors.description = 'Veuillez fournir une description d\'au moins 10 caractères';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Save secteur d'activité data
      const secteurData: SecteurActivite = {
        demande_id: demandeId,
        secteur: formData.secteur,
        autre_secteur: formData.secteur === 'autres' ? formData.autre_secteur : null,
        description: formData.description,
      };
      
      await saveSecteurActivite(secteurData);
      
      // Update progress
      await updateDemandeProgress(demandeId, currentStep, totalSteps);
      
      onComplete();
    } catch (error) {
      console.error('Error saving secteur d\'activité data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when field is changed
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSecteurChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, secteur: value }));
    
    // Clear secteur error
    if (errors.secteur) {
      setErrors(prev => ({ ...prev, secteur: undefined }));
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        Quel sera le secteur d&apos;activité de votre société?
      </Typography>
      
      <Typography variant="body1" color="text.secondary" paragraph>
        Sélectionnez le secteur qui correspond le mieux à votre future activité.
      </Typography>
      
      <FormControl 
        component="fieldset" 
        fullWidth 
        error={!!errors.secteur}
        sx={{ mb: 3 }}
      >
        <RadioGroup 
          name="secteur" 
          value={formData.secteur} 
          onChange={handleSecteurChange}
        >
          <Grid container spacing={2} sx={{ mt: 1 }}>
            {secteurOptions.map((option) => (
              <Grid item xs={12} sm={6} md={3} key={option.value}>
                <Paper
                  elevation={3}
                  sx={{
                    p: 2,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    borderColor: formData.secteur === option.value ? 'primary.main' : 'transparent',
                    borderWidth: 2,
                    borderStyle: 'solid',
                    bgcolor: formData.secteur === option.value ? 'action.selected' : 'background.paper',
                    '&:hover': {
                      bgcolor: 'action.hover',
                    }
                  }}
                  onClick={() => setFormData(prev => ({ ...prev, secteur: option.value }))}
                >
                  <FormControlLabel
                    value={option.value}
                    control={<Radio sx={{ display: 'none' }} />}
                    label=""
                    sx={{ m: 0, width: '100%', height: '100%', position: 'absolute', opacity: 0 }}
                  />
                  <Box sx={{ fontSize: 40, color: 'primary.main', mb: 1 }}>
                    {option.icon}
                  </Box>
                  <Typography variant="subtitle1" align="center">
                    {option.label}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </RadioGroup>
        {errors.secteur && (
          <Typography variant="caption" color="error">
            {errors.secteur}
          </Typography>
        )}
      </FormControl>
      
      {formData.secteur === 'autres' && (
        <TextField
          margin="normal"
          required
          fullWidth
          id="autre_secteur"
          label="Précisez votre secteur d'activité"
          name="autre_secteur"
          value={formData.autre_secteur}
          onChange={handleChange}
          error={!!errors.autre_secteur}
          helperText={errors.autre_secteur}
          sx={{ mb: 3 }}
        />
      )}
      
      <TextField
        margin="normal"
        required
        fullWidth
        id="description"
        label="Décrivez votre activité en détail"
        name="description"
        value={formData.description}
        onChange={handleChange}
        error={!!errors.description}
        helperText={errors.description || "Décrivez brièvement votre activité, vos produits ou services, et votre clientèle cible."}
        multiline
        rows={4}
        sx={{ mb: 4 }}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end" sx={{ position: 'absolute', bottom: 8, right: 8 }}>
              <Typography variant="caption" color={formData.description.length < 10 ? "error" : "text.secondary"}>
                {formData.description.length}/500
              </Typography>
            </InputAdornment>
          )
        }}
      />
      
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
        <Button
          onClick={onPrevious}
          startIcon={<NavigateBeforeIcon />}
        >
          Précédent
        </Button>
        
        <LoadingButton
          type="submit"
          variant="contained"
          loading={isLoading}
          endIcon={<NavigateNextIcon />}
        >
          Continuer
        </LoadingButton>
      </Box>
    </Box>
  );
};

export default SecteurActiviteForm; 