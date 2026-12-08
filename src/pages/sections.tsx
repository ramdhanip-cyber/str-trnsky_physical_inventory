import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Alert,
  Box,
  CircularProgress,
  Chip,
  IconButton,
  Tabs,
  Tab,
  Avatar,
  Stack,
  alpha,
} from "@mui/material";
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DescriptionIcon from '@mui/icons-material/Description';
import CloseIcon from '@mui/icons-material/Close';
import StorageIcon from '@mui/icons-material/Storage';
import DownloadIcon from '@mui/icons-material/Download';
import LayersIcon from '@mui/icons-material/Layers';
import * as XLSX from 'xlsx';
import { servicesAPI } from '../config/api';
import { isRoleHidden } from '../config/roleVisibility';

const BRAND = '#0C2C48';
const BRAND_GRADIENT = 'linear-gradient(135deg, #0C2C48 0%, #1E5A8A 100%)';

interface SectionsProps {
  open: boolean;
  onClose: () => void;
  onCreate: () => void;
  location_id: string;
  warehouse: string;
  location_desc: string;
  branch: string;
  existingSections: string[];
}

const Sections: React.FC<SectionsProps> = ({
  open,
  onClose,
  onCreate,
  location_id,
  warehouse,
  location_desc,
  branch,
  existingSections
}) => {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [cleanedSections, setCleanedSections] = useState<string[]>([]);
  const [duplicatesInFile, setDuplicatesInFile] = useState<number>(0);
  const [duplicatesExisting, setDuplicatesExisting] = useState<number>(0);
  const [duplicateNamesInFile, setDuplicateNamesInFile] = useState<string[]>([]);
  const [duplicateNamesExisting, setDuplicateNamesExisting] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [creationSuccess, setCreationSuccess] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [preloadSections, setPreloadSections] = useState<{loc_loc: string}[]>([]);
  const [isLoadingPreload, setIsLoadingPreload] = useState<boolean>(false);
  const [selectedPreloadSections, setSelectedPreloadSections] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentExistingSections, setCurrentExistingSections] = useState<string[]>(existingSections || []);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  /** Raw names from the latest Excel parse (before existing-section filter) */
  const [parsedUploadSections, setParsedUploadSections] = useState<string[]>([]);

  const hasExistingSections = currentExistingSections && currentExistingSections.length > 0;

  const normalizeSectionName = (value: unknown): string =>
    String(value ?? '')
      .trim()
      .replace(/\s+/g, ' ');

  const sectionKey = (value: string): string => normalizeSectionName(value).toLowerCase();

  /** Deduplicate upload rows and drop names that already exist for this location. */
  const applySectionDuplicateChecks = (
    rawSections: string[],
    existing: string[]
  ): {
    cleaned: string[];
    inFileDupCount: number;
    existingDupCount: number;
    inFileDupNames: string[];
    existingDupNames: string[];
  } => {
    const existingKeys = new Set(existing.map(sectionKey).filter(Boolean));
    const seenInFile = new Set<string>();
    const inFileDupNameSet = new Set<string>();
    const existingDupNameSet = new Set<string>();
    const cleaned: string[] = [];
    let inFileDupCount = 0;
    let existingDupCount = 0;

    for (const raw of rawSections) {
      const name = normalizeSectionName(raw);
      if (!name) continue;
      const key = sectionKey(name);

      if (seenInFile.has(key)) {
        inFileDupCount += 1;
        inFileDupNameSet.add(name);
        continue;
      }
      seenInFile.add(key);

      if (existingKeys.has(key)) {
        existingDupCount += 1;
        existingDupNameSet.add(name);
        continue;
      }

      cleaned.push(name);
    }

    return {
      cleaned,
      inFileDupCount,
      existingDupCount,
      inFileDupNames: [...inFileDupNameSet],
      existingDupNames: [...existingDupNameSet],
    };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.name.match(/\.(xlsx|xls|csv)$/)) {
      setError("Please upload a valid Excel file (xlsx, xls, or csv)");
      return;
    }

    setUploadedFile(file);
    processExcelFile(file);
    // Allow re-selecting the same file
    e.target.value = '';
  };

  const processExcelFile = (file: File) => {
    setIsProcessing(true);
    setError(null);
    setDuplicatesInFile(0);
    setDuplicatesExisting(0);
    setDuplicateNamesInFile([]);
    setDuplicateNamesExisting([]);
    setCleanedSections([]);
    setParsedUploadSections([]);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Extract sections from the first column (strings or numbers from Excel)
        const sections: string[] = [];
        jsonData.forEach((row: any) => {
          if (row == null || row[0] == null || row[0] === '') return;
          const section = normalizeSectionName(row[0]);
          // Skip header-like first cell
          if (!section) return;
          if (sectionKey(section) === 'section' || sectionKey(section) === 'section name' || sectionKey(section) === 'section_desc') {
            return;
          }
          sections.push(section);
        });

        if (sections.length === 0) {
          setError('No section names found in the first column of the uploaded file.');
          setIsProcessing(false);
          return;
        }

        setParsedUploadSections(sections);
        const result = applySectionDuplicateChecks(sections, currentExistingSections);
        setCleanedSections(result.cleaned);
        setDuplicatesInFile(result.inFileDupCount);
        setDuplicatesExisting(result.existingDupCount);
        setDuplicateNamesInFile(result.inFileDupNames);
        setDuplicateNamesExisting(result.existingDupNames);

        if (result.cleaned.length === 0) {
          const parts: string[] = [];
          if (result.inFileDupCount > 0) {
            parts.push(`${result.inFileDupCount} duplicate row(s) within the file`);
          }
          if (result.existingDupCount > 0) {
            parts.push(`${result.existingDupCount} section(s) already exist for this location`);
          }
          setError(
            parts.length > 0
              ? `No new sections to create. ${parts.join('; ')}.`
              : 'No valid sections to create after checking for duplicates.'
          );
        }

        setIsProcessing(false);
      } catch (error) {
        console.error('Error processing Excel file:', error);
        setError('Failed to process Excel file. Please check the file format.');
        setIsProcessing(false);
      }
    };

    reader.readAsBinaryString(file);
  };

  const handleCreateFromPreload = async () => {
    if (selectedPreloadSections.length === 0) {
      setError("Please select at least one section to create");
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const response = await servicesAPI.createBulkSections({
        location_id: location_id,
        sections: selectedPreloadSections
      });

      console.log('Bulk sections created from preload:', response.data);
      
      const { created, skipped } = response.data;
      let successMessage = `${created} sections created successfully`;
      if (skipped > 0) {
        successMessage += `, ${skipped} sections already existed`;
      }
      
      setSuccess(successMessage);
      setCreationSuccess(true);
      onCreate();
    } catch (error) {
      console.error("Error creating sections from preload:", error);
      setError("Failed to create sections. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateSections = async () => {
    if (cleanedSections.length === 0) {
      setError("No valid sections to create after cleaning the data");
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const response = await servicesAPI.createBulkSections({
        location_id: location_id,
        sections: cleanedSections
      });

      console.log('Bulk sections created from Excel:', response.data);
      
      // Show detailed success message
      const { created, skipped, duplicatesInRequest } = response.data;
      let successMessage = `${created} sections created successfully`;
      if (duplicatesInRequest > 0) {
        successMessage += `, ${duplicatesInRequest} duplicate(s) in upload skipped`;
      }
      const alreadyExisted = Math.max(0, (skipped || 0) - (duplicatesInRequest || 0));
      if (alreadyExisted > 0) {
        successMessage += `, ${alreadyExisted} already existed`;
      }
      
      console.log(successMessage);
      setSuccess(successMessage);
      setCreationSuccess(true);
      onCreate();
    } catch (error) {
      console.error("Error creating sections:", error);
      setError("Failed to create sections. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setCleanedSections([]);
    setParsedUploadSections([]);
    setDuplicatesInFile(0);
    setDuplicatesExisting(0);
    setDuplicateNamesInFile([]);
    setDuplicateNamesExisting([]);
    setError(null);
  };

  const handleClose = () => {
    setUploadedFile(null);
    setCleanedSections([]);
    setParsedUploadSections([]);
    setDuplicatesInFile(0);
    setDuplicatesExisting(0);
    setDuplicateNamesInFile([]);
    setDuplicateNamesExisting([]);
    setCreationSuccess(false);
    setError(null);
    setSuccess(null);
    setActiveTab(0);
    setPreloadSections([]);
    setSelectedPreloadSections([]);
    onClose();
  };

  useEffect(() => {
    if (open) {
      setUploadedFile(null);
      setCleanedSections([]);
      setParsedUploadSections([]);
      setDuplicatesInFile(0);
      setDuplicatesExisting(0);
      setDuplicateNamesInFile([]);
      setDuplicateNamesExisting([]);
      setCreationSuccess(false);
      setError(null);
      setSuccess(null);
      setActiveTab(0);
      setPreloadSections([]);
      setSelectedPreloadSections([]);
    }
  }, [open]);

  useEffect(() => {
    if (open && activeTab === 1 && preloadSections.length === 0) {
      loadPreloadSections();
    }
  }, [open, activeTab]);

  useEffect(() => {
    if (open) {
      fetchExistingSections();
    }
  }, [open]);

  // Re-run duplicate checks once existing sections finish loading (or change)
  useEffect(() => {
    if (parsedUploadSections.length === 0) return;
    const result = applySectionDuplicateChecks(parsedUploadSections, currentExistingSections);
    setCleanedSections(result.cleaned);
    setDuplicatesInFile(result.inFileDupCount);
    setDuplicatesExisting(result.existingDupCount);
    setDuplicateNamesInFile(result.inFileDupNames);
    setDuplicateNamesExisting(result.existingDupNames);
    if (result.cleaned.length === 0 && parsedUploadSections.length > 0) {
      const parts: string[] = [];
      if (result.inFileDupCount > 0) {
        parts.push(`${result.inFileDupCount} duplicate row(s) within the file`);
      }
      if (result.existingDupCount > 0) {
        parts.push(`${result.existingDupCount} section(s) already exist for this location`);
      }
      setError(
        parts.length > 0
          ? `No new sections to create. ${parts.join('; ')}.`
          : 'No valid sections to create after checking for duplicates.'
      );
    } else if (result.cleaned.length > 0) {
      setError(null);
    }
  }, [currentExistingSections, parsedUploadSections]);

  const fetchExistingSections = async () => {
    try {
      const response = await servicesAPI.getSections(location_id);
      const existingSectionNames = (Array.isArray(response.data) ? response.data : [])
        .map((section: any) => section.section_desc)
        .filter(Boolean);
      setCurrentExistingSections(existingSectionNames);
    } catch (error) {
      console.error('Error fetching existing sections:', error);
      setCurrentExistingSections(existingSections || []);
    }
  };

  const loadPreloadSections = async () => {
    setIsLoadingPreload(true);
    try {
      const response = await servicesAPI.getPreloadSections(warehouse);
      console.log('Preload sections response:', response.data);
      
      // The main project returns response.data directly, which contains the Data array
      const sections = Array.isArray(response.data.Data) ? response.data.Data : [];
      setPreloadSections(sections);
    } catch (error) {
      console.error('Error loading preload sections:', error);
      setError('Failed to load preload sections');
      setPreloadSections([]); // Set empty array on error
    } finally {
      setIsLoadingPreload(false);
    }
  };

  const handlePreloadSectionToggle = (section: string) => {
    // Don't allow toggling if the section already exists
    const key = sectionKey(section);
    if (currentExistingSections.some((s) => sectionKey(s) === key)) {
      return;
    }
    
    setSelectedPreloadSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const handleExportSectionsManagement = async () => {
    try {
      setIsExporting(true);
      setError(null);
      setSuccess(null);

      const [sectionsResponse, assignedResponse, teamsResponse] = await Promise.all([
        servicesAPI.getSections(location_id),
        servicesAPI.getAssignedLocations(),
        servicesAPI.getTeamsWithMembers()
      ]);

      const sectionsData = Array.isArray(sectionsResponse.data) ? sectionsResponse.data : [];
      const assignedData = Array.isArray(assignedResponse.data) ? assignedResponse.data : [];
      const teamsData = Array.isArray(teamsResponse.data) ? teamsResponse.data : [];

      const locationAssignments = assignedData.filter(
        (assignment: any) => assignment.location_id?.toString() === location_id.toString()
      );

      const rows = sectionsData.map((section: any, index: number) => {
        const assignment = locationAssignments.find(
          (a: any) => a.sub_location_id?.toString() === section.section_id?.toString()
        );

        const team = assignment
          ? teamsData.find((t: any) => t.team_id?.toString() === assignment.team_id?.toString())
          : null;

        const groupedMembers: Record<string, Set<string>> = {};
        if (team?.members) {
          team.members.forEach((member: any) => {
            const name = typeof member.full_name === 'string' ? member.full_name.trim() : '';
            const role = typeof member.role_desc === 'string' ? member.role_desc.trim() : '';
            if (!name || isRoleHidden(role)) return;
            if (!groupedMembers[name]) groupedMembers[name] = new Set<string>();
            if (role) groupedMembers[name].add(role);
          });
        }
        const memberWithRoles = Object.entries(groupedMembers).map(([name, roleSet]) => {
          const roles = Array.from(roleSet);
          return roles.length > 0 ? `${name} (${roles.join(', ')})` : name;
        });

        return {
          'No.': index + 1,
          'Section Name': section.section_desc || '-',
          'Assigned Team': assignment?.team_name || team?.team_name || 'Not Assigned',
          'Team Members & Roles': memberWithRoles.length > 0 ? memberWithRoles.join('; ') : '-',
          'Assignment Status': assignment?.status || 'Not Assigned',
          'Assigned At': assignment?.assigned_at ? new Date(assignment.assigned_at).toLocaleString() : '-'
        };
      });

      const worksheet = XLSX.utils.json_to_sheet([]);
      XLSX.utils.sheet_add_aoa(worksheet, [
        ['Sections Management Export'],
        [`Location: ${location_desc} | Branch: ${branch} | Warehouse: ${warehouse}`],
        [`Generated: ${new Date().toLocaleString()}`],
        []
      ], { origin: 'A1' });
      XLSX.utils.sheet_add_json(worksheet, rows, { origin: 'A5', skipHeader: false });
      worksheet['!cols'] = [
        { wch: 6 },
        { wch: 24 },
        { wch: 24 },
        { wch: 70 },
        { wch: 20 },
        { wch: 22 }
      ];
      worksheet['!autofilter'] = { ref: 'A5:F5' };
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Sections Export');
      const fileName = `Sections_Management_${location_id}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(workbook, fileName);

      setSuccess('Sections Management exported successfully.');
    } catch (exportError) {
      console.error('Error exporting sections management:', exportError);
      setError('Failed to export sections data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          overflow: 'hidden',
          boxShadow: '0 16px 48px rgba(12,44,72,0.2)',
        },
      }}
    >
      <DialogTitle
        sx={{
          background: BRAND_GRADIENT,
          color: '#fff',
          py: 2,
          px: 2.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Avatar
          sx={{
            width: 40,
            height: 40,
            bgcolor: 'rgba(255,255,255,0.16)',
            border: '1px solid rgba(255,255,255,0.25)',
          }}
        >
          {creationSuccess ? <CheckCircleIcon sx={{ fontSize: 22 }} /> : <LayersIcon sx={{ fontSize: 22 }} />}
        </Avatar>
        <Box flex={1} minWidth={0}>
          <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.2 }}>
            {creationSuccess ? 'Sections Created Successfully' : 'Create New Sections'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
            {location_desc} · {branch} · {warehouse}
          </Typography>
        </Box>
        <IconButton
          onClick={handleClose}
          size="small"
          sx={{
            color: '#fff',
            bgcolor: 'rgba(255,255,255,0.12)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        {hasExistingSections && !creationSuccess && (
          <Alert severity="info" sx={{ mb: 2, borderRadius: 1.5 }}>
            Sections already exist for this location: {currentExistingSections.join(', ')}
          </Alert>
        )}

        {creationSuccess ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              py: 4,
              px: 2,
              borderRadius: 2,
              border: `1px solid ${alpha(BRAND, 0.1)}`,
              bgcolor: alpha('#2e7d32', 0.04),
            }}
          >
            <Avatar
              sx={{
                width: 64,
                height: 64,
                mb: 2,
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
              }}
            >
              <CheckCircleIcon sx={{ fontSize: 36 }} />
            </Avatar>
            <Typography variant="h6" fontWeight={700} sx={{ color: BRAND, mb: 0.5 }}>
              Sections Created
            </Typography>
            {success && (
              <Typography variant="body2" color="text.secondary" textAlign="center">
                {success}
              </Typography>
            )}
          </Box>
        ) : (
          <>
            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: 1.5 }} onClose={() => setError(null)}>
                {error}
              </Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 2, borderRadius: 1.5 }} onClose={() => setSuccess(null)}>
                {success}
              </Alert>
            )}

            <Tabs
              value={activeTab}
              onChange={(_, newValue) => setActiveTab(newValue)}
              sx={{
                mb: 2.5,
                minHeight: 44,
                borderBottom: `1px solid ${alpha(BRAND, 0.1)}`,
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 700,
                  minHeight: 44,
                  color: alpha(BRAND, 0.5),
                  '&.Mui-selected': { color: BRAND },
                },
                '& .MuiTabs-indicator': {
                  height: 3,
                  borderRadius: '3px 3px 0 0',
                  background: BRAND_GRADIENT,
                },
              }}
            >
              <Tab icon={<CloudUploadIcon />} label="Upload Excel File" iconPosition="start" />
              <Tab icon={<StorageIcon />} label="Select from Preload" iconPosition="start" />
            </Tabs>

            {activeTab === 0 && (
              <Box>
                <Box
                  sx={{
                    p: 2.5,
                    mb: 2,
                    borderRadius: 2,
                    border: `1px dashed ${alpha(BRAND, 0.25)}`,
                    bgcolor: alpha(BRAND, 0.02),
                    textAlign: 'center',
                  }}
                >
                  <input
                    accept=".xlsx,.xls,.csv"
                    style={{ display: 'none' }}
                    id="excel-upload"
                    type="file"
                    onChange={handleFileUpload}
                  />
                  <label htmlFor="excel-upload">
                    <Button
                      variant="contained"
                      component="span"
                      startIcon={<CloudUploadIcon />}
                      sx={{
                        mb: 1.25,
                        textTransform: 'none',
                        fontWeight: 700,
                        background: BRAND_GRADIENT,
                        boxShadow: 'none',
                        '&:hover': {
                          background: BRAND_GRADIENT,
                          filter: 'brightness(1.05)',
                          boxShadow: 'none',
                        },
                      }}
                    >
                      Upload Excel File
                    </Button>
                  </label>
                  <Typography variant="body2" color="text.secondary">
                    Upload an Excel file with section names in the first column
                  </Typography>
                </Box>

                {uploadedFile && (
                  <Box
                    sx={{
                      mb: 2,
                      p: 1.75,
                      borderRadius: 2,
                      border: `1px solid ${alpha(BRAND, 0.12)}`,
                      bgcolor: alpha(BRAND, 0.02),
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: cleanedSections.length || isProcessing ? 1.5 : 0 }}>
                      <Avatar
                        sx={{
                          width: 36,
                          height: 36,
                          background: BRAND_GRADIENT,
                        }}
                      >
                        <DescriptionIcon sx={{ fontSize: 18 }} />
                      </Avatar>
                      <Box flex={1} minWidth={0}>
                        <Typography variant="body2" fontWeight={700} noWrap sx={{ color: BRAND }}>
                          {uploadedFile.name}
                        </Typography>
                        {(cleanedSections.length > 0 || duplicatesInFile > 0 || duplicatesExisting > 0) && (
                          <Typography variant="caption" color="text.secondary">
                            {cleanedSections.length} new section{cleanedSections.length === 1 ? '' : 's'}
                            {duplicatesInFile > 0 && ` · ${duplicatesInFile} duplicate row(s) in file`}
                            {duplicatesExisting > 0 && ` · ${duplicatesExisting} already exist`}
                          </Typography>
                        )}
                      </Box>
                      <IconButton
                        size="small"
                        onClick={handleRemoveFile}
                        sx={{
                          color: 'error.main',
                          border: `1px solid ${alpha('#d32f2f', 0.25)}`,
                          borderRadius: 1.5,
                        }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Box>

                    {isProcessing && (
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <CircularProgress size={18} sx={{ color: BRAND }} />
                        <Typography variant="body2" color="text.secondary">
                          Processing file…
                        </Typography>
                      </Stack>
                    )}

                    {(duplicatesInFile > 0 || duplicatesExisting > 0) && (
                      <Alert severity="warning" sx={{ mb: cleanedSections.length ? 1.5 : 0, borderRadius: 2 }}>
                        {duplicatesInFile > 0 && (
                          <Typography variant="body2" sx={{ mb: duplicatesExisting > 0 ? 0.5 : 0 }}>
                            Duplicate in upload{duplicateNamesInFile.length ? `: ${duplicateNamesInFile.join(', ')}` : ''}
                            {' '}({duplicatesInFile} repeated row{duplicatesInFile === 1 ? '' : 's'} skipped)
                          </Typography>
                        )}
                        {duplicatesExisting > 0 && (
                          <Typography variant="body2">
                            Already exist for this location
                            {duplicateNamesExisting.length ? `: ${duplicateNamesExisting.join(', ')}` : ''}
                            {' '}({duplicatesExisting} skipped)
                          </Typography>
                        )}
                      </Alert>
                    )}

                    {cleanedSections.length > 0 && (
                      <Box
                        sx={{
                          maxHeight: 160,
                          overflow: 'auto',
                          p: 1,
                          borderRadius: 1.5,
                          border: `1px solid ${alpha(BRAND, 0.1)}`,
                          bgcolor: '#fff',
                        }}
                      >
                        {cleanedSections.map((section, index) => (
                          <Chip
                            key={index}
                            label={section}
                            size="small"
                            sx={{
                              m: 0.4,
                              fontWeight: 600,
                              color: BRAND,
                              borderColor: alpha(BRAND, 0.2),
                            }}
                            variant="outlined"
                          />
                        ))}
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            )}

            {activeTab === 1 && (
              <Box>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                  <Typography variant="body2" color="text.secondary">
                    Select sections from the preloaded list for <strong>{warehouse}</strong>
                  </Typography>
                  {selectedPreloadSections.length > 0 && (
                    <Chip
                      size="small"
                      label={`${selectedPreloadSections.length} selected`}
                      sx={{
                        height: 24,
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        color: '#fff',
                        background: BRAND_GRADIENT,
                      }}
                    />
                  )}
                </Box>

                {isLoadingPreload ? (
                  <Stack direction="row" alignItems="center" spacing={1} py={3} justifyContent="center">
                    <CircularProgress size={20} sx={{ color: BRAND }} />
                    <Typography variant="body2" color="text.secondary">
                      Loading preload sections…
                    </Typography>
                  </Stack>
                ) : (
                  <Box
                    sx={{
                      maxHeight: 300,
                      overflow: 'auto',
                      p: 1.25,
                      borderRadius: 2,
                      border: `1px solid ${alpha(BRAND, 0.12)}`,
                      bgcolor: alpha(BRAND, 0.02),
                    }}
                  >
                    {Array.isArray(preloadSections) && preloadSections.length > 0 ? (
                      preloadSections
                        .filter((section) => section.loc_loc && section.loc_loc.trim() !== '')
                        .map((section, index) => {
                          const isExisting = currentExistingSections.some(
                            (s) => sectionKey(s) === sectionKey(section.loc_loc)
                          );
                          const isSelected = selectedPreloadSections.includes(section.loc_loc);

                          return (
                            <Chip
                              key={index}
                              label={isExisting ? `${section.loc_loc} (Already Created)` : section.loc_loc}
                              onClick={() => handlePreloadSectionToggle(section.loc_loc)}
                              color={isSelected ? 'primary' : 'default'}
                              variant={isSelected ? 'filled' : 'outlined'}
                              disabled={isExisting}
                              sx={{
                                m: 0.5,
                                fontWeight: 600,
                                opacity: isExisting ? 0.5 : 1,
                                cursor: isExisting ? 'not-allowed' : 'pointer',
                                ...(isSelected
                                  ? {
                                      background: BRAND_GRADIENT,
                                      color: '#fff',
                                    }
                                  : {
                                      color: BRAND,
                                      borderColor: alpha(BRAND, 0.25),
                                    }),
                                '&.Mui-disabled': {
                                  opacity: 0.5,
                                  textDecoration: 'line-through',
                                },
                              }}
                            />
                          );
                        })
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                        No preload sections available for {warehouse}
                      </Typography>
                    )}
                  </Box>
                )}
              </Box>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 2.5,
          py: 2,
          gap: 1,
          borderTop: `1px solid ${alpha(BRAND, 0.08)}`,
          flexWrap: 'wrap',
        }}
      >
        <Button
          onClick={handleExportSectionsManagement}
          variant="outlined"
          startIcon={isExporting ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />}
          disabled={isExporting}
          sx={{
            mr: 'auto',
            textTransform: 'none',
            fontWeight: 600,
            color: BRAND,
            borderColor: alpha(BRAND, 0.25),
            '&:hover': {
              borderColor: BRAND,
              bgcolor: alpha(BRAND, 0.04),
            },
          }}
        >
          {isExporting ? 'Exporting…' : 'Export'}
        </Button>
        <Button
          onClick={handleClose}
          sx={{ textTransform: 'none', fontWeight: 600, color: BRAND }}
        >
          {creationSuccess ? 'Close' : 'Cancel'}
        </Button>
        {!creationSuccess && !hasExistingSections && (
          <>
            {activeTab === 0 && cleanedSections.length > 0 && (
              <Button
                onClick={handleCreateSections}
                variant="contained"
                disabled={isCreating}
                startIcon={isCreating ? <CircularProgress size={18} color="inherit" /> : <LayersIcon />}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 2.5,
                  background: BRAND_GRADIENT,
                  boxShadow: 'none',
                  '&:hover': {
                    background: BRAND_GRADIENT,
                    filter: 'brightness(1.05)',
                    boxShadow: 'none',
                  },
                }}
              >
                {isCreating ? 'Creating…' : 'Create Sections'}
              </Button>
            )}
            {activeTab === 1 && selectedPreloadSections.length > 0 && (
              <Button
                onClick={handleCreateFromPreload}
                variant="contained"
                disabled={isCreating}
                startIcon={isCreating ? <CircularProgress size={18} color="inherit" /> : <LayersIcon />}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 2.5,
                  background: BRAND_GRADIENT,
                  boxShadow: 'none',
                  '&:hover': {
                    background: BRAND_GRADIENT,
                    filter: 'brightness(1.05)',
                    boxShadow: 'none',
                  },
                }}
              >
                {isCreating ? 'Creating…' : `Create ${selectedPreloadSections.length} Sections`}
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default Sections;