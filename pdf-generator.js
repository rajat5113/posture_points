// pdf-generator.js - PDF Report Generation for Manual Point Analysis

const PDFGenerator = {
    init() {
        this.initializeModalEventListeners();
        console.log('PDF Generator module initialized for manual analysis');
    },

    // Generate AI summary using manual point analysis data
    async generateAISummary(analysisData) {
        console.log('Generating AI summary for manual point analysis...');
        
        try {
            // Format the manual analysis data for ChatGPT
            let dataString = "Manual Posture Analysis Data:\n\n";
            dataString += "Horizontal Deviation Measurements:\n";
            
            if (analysisData && analysisData.measurements) {
                analysisData.measurements.forEach(measurement => {
                    dataString += `- ${measurement.name}: ${measurement.deviation.toFixed(1)}° deviation (${measurement.status})\n`;
                    if (measurement.higherSide !== 'equal') {
                        dataString += `  Higher side: ${measurement.higherSide}, Height difference: ${measurement.heightDifference}px\n`;
                    }
                });
            }

            dataString += "\nIdentified Issues:\n";
            if (analysisData && analysisData.issues && analysisData.issues.length > 0) {
                analysisData.issues.forEach(issue => {
                    dataString += `- ${issue}\n`;
                });
            } else {
                dataString += "- No significant postural deviations detected\n";
            }

            dataString += `\nOverall Postural Score: ${analysisData?.overallScore || 'N/A'}/100\n`;
            dataString += `Total Deviation: ${analysisData?.totalDeviation || 'N/A'}°\n`;

            const response = await fetch('/api/generate-summary', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    analysisData: {
                        front: { 
                            measurements: this.formatMeasurementsForAPI(analysisData?.measurements || []),
                            issues: analysisData?.issues || []
                        }
                    }
                })
            });

            if (!response.ok) {
                throw new Error(`API call failed: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }

            return {
                summary: data.summary || "Unable to generate summary.",
                exercises: data.exercises || "Unable to generate exercise recommendations."
            };

        } catch (error) {
            console.error("API call failed:", error);
            return {
                summary: `Manual Postural Analysis Results:\n\nThis assessment identified ${analysisData?.measurements?.length || 0} anatomical reference points with the following findings:\n\n${analysisData?.issues?.join('\n') || 'No issues identified'}\n\nOverall postural alignment score: ${analysisData?.overallScore || 0}/100\n\nRecommendation: ${analysisData?.overallScore > 80 ? 'Good postural alignment maintained' : 'Consider implementing corrective exercises'}`,
                exercises: this.generateFallbackExercises(analysisData)
            };
        }
    },

    formatMeasurementsForAPI(measurements) {
        const formatted = {};
        measurements.forEach((measurement, index) => {
            formatted[`${measurement.name.toLowerCase()}Deviation`] = measurement.deviation;
            formatted[`${measurement.name.toLowerCase()}Status`] = measurement.status;
        });
        return formatted;
    },

    generateFallbackExercises(analysisData) {
        if (!analysisData || !analysisData.measurements) {
            return "Complete postural analysis to receive personalized exercise recommendations.";
        }

        const exercises = [];
        const severeDeviations = analysisData.measurements.filter(m => m.severity === 'severe');
        const moderateDeviations = analysisData.measurements.filter(m => m.severity === 'moderate');
        
        if (severeDeviations.length > 0) {
            exercises.push("Priority Corrective Exercises:");
            severeDeviations.forEach(dev => {
                exercises.push(`• ${dev.name} alignment exercises - 3 sets daily`);
            });
        }
        
        if (moderateDeviations.length > 0) {
            exercises.push("Supporting Exercises:");
            moderateDeviations.forEach(dev => {
                exercises.push(`• ${dev.name} strengthening - 2 sets, 3x per week`);
            });
        }
        
        exercises.push("General Maintenance:");
        exercises.push("• Postural awareness breaks every 30 minutes");
        exercises.push("• Daily movement and stretching routine");
        
        return exercises.join('\n');
    },

    initializeModalEventListeners() {
        const pdfPreviewModal = document.getElementById('pdfPreviewModal');
        const closeModalBtn = document.getElementById('closeModalBtn');
        const downloadFinalBtn = document.getElementById('downloadFinalBtn');
        const cancelEditBtn = document.getElementById('cancelEditBtn');
        const saveChangesBtn = document.getElementById('saveChangesBtn');

        if (closeModalBtn) closeModalBtn.addEventListener('click', () => this.hideModal());
        if (cancelEditBtn) cancelEditBtn.addEventListener('click', () => this.hideModal());
        if (saveChangesBtn) saveChangesBtn.addEventListener('click', () => this.handleSaveChanges());
        if (downloadFinalBtn) {
            downloadFinalBtn.addEventListener('click', () => {
                this.generateManualAnalysisPDF();
                this.hideModal();
            });
        }
        if (pdfPreviewModal) {
            pdfPreviewModal.addEventListener('click', (e) => {
                if (e.target === pdfPreviewModal) this.hideModal();
            });
        }
    },

    async showPDFEditModal() {
        console.log('Showing PDF edit modal for manual analysis...');
        const pdfPreviewModal = document.getElementById('pdfPreviewModal');
        if (!pdfPreviewModal) {
            console.error('PDF preview modal not found');
            return;
        }

        // Show modal and set default values
        pdfPreviewModal.classList.remove('hidden');
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('assessmentDate').value = today;
        document.getElementById('patientName').value = 'Patient Name';
        document.getElementById('clinicianName').value = 'Clinician Name';

        // Update status
        const statusText = document.getElementById('statusText');
        if (statusText) statusText.innerHTML = 'Generating AI-powered clinical summary... <div class="loading"></div>';
        
        this.setTextareaValue('clinicalSummary', 'Generating AI summary...');
        this.setTextareaValue('exerciseProtocol', 'Generating AI exercise recommendations...');
        
        // Generate and populate AI content
        const aiContent = await this.generateAISummary(window.AppState?.analysisResults);
        this.setTextareaValue('clinicalSummary', aiContent.summary);
        this.setTextareaValue('exerciseProtocol', aiContent.exercises);
        
        if (statusText) statusText.innerHTML = 'AI summary generated. Please review and edit before downloading.';
        
        // Generate preview and enable download
        this.generateManualAnalysisPreview();
        document.getElementById('downloadFinalBtn').disabled = false;
        
        // Add real-time update listeners
        this.addRealtimeUpdateListeners();
    },

    generateManualAnalysisPreview() {
        const reportPreview = document.getElementById('reportPreview');
        if (!reportPreview) return;

        let previewHTML = this.generatePatientInfoHTML();
        previewHTML += this.generateManualMeasurementTableHTML();
        
        const clinicalSummary = this.getInputValue('clinicalSummary');
        if (clinicalSummary) {
            previewHTML += this.createPreviewSection('Clinical Assessment Summary', clinicalSummary);
        }
        
        const exerciseProtocol = this.getInputValue('exerciseProtocol');
        if (exerciseProtocol) {
            previewHTML += this.createPreviewSection('Exercise Protocol', exerciseProtocol);
        }
        
        const additionalNotes = this.getInputValue('additionalNotes');
        if (additionalNotes) {
            previewHTML += this.createPreviewSection('Additional Notes', additionalNotes);
        }
        
        reportPreview.innerHTML = previewHTML;
    },

    generateManualMeasurementTableHTML() {
        if (!window.AppState || !window.AppState.analysisResults) {
            return '<div class="report-section"><h4>No Analysis Data Available</h4></div>';
        }

        const results = window.AppState.analysisResults;
        const measurements = results.measurements || [];
        
        const headerCellStyle = "border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5; color: #333;";
        const centerHeaderCellStyle = "border: 1px solid #ddd; padding: 8px; text-align: center; background-color: #f5f5f5; color: #333;";
        const dataCellStyle = "border: 1px solid #ddd; padding: 8px; color: #333;";
        const centerDataCellStyle = "border: 1px solid #ddd; padding: 8px; text-align: center; color: #333;";

        let tableHTML = `
            <div class="report-section">
                <h4>Manual Point Analysis - Horizontal Deviation Measurements</h4>
                <table style="width: 100%; border-collapse: collapse; margin: 10px 0;">
                    <thead>
                        <tr>
                            <th style="${headerCellStyle}">Anatomical Point Pair</th>
                            <th style="${centerHeaderCellStyle}">Deviation Angle</th>
                            <th style="${centerHeaderCellStyle}">Higher Side</th>
                            <th style="${centerHeaderCellStyle}">Height Difference</th>
                            <th style="${centerHeaderCellStyle}">Clinical Status</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        measurements.forEach((measurement, index) => {
            const bgColor = index % 2 === 0 ? '#ffffff' : '#f9f9f9';
            const statusColor = measurement.severity === 'severe' ? '#dc3545' : 
                               measurement.severity === 'moderate' ? '#fd7e14' : 
                               measurement.severity === 'mild' ? '#ffc107' : '#28a745';
            
            tableHTML += `
                <tr style="background-color: ${bgColor};">
                    <td style="${dataCellStyle}">${measurement.name}</td>
                    <td style="${centerDataCellStyle}">${measurement.deviation.toFixed(1)}°</td>
                    <td style="${centerDataCellStyle}">${measurement.higherSide}</td>
                    <td style="${centerDataCellStyle}">${measurement.heightDifference}px</td>
                    <td style="${centerDataCellStyle}; color: ${statusColor}; font-weight: bold;">${measurement.status}</td>
                </tr>
            `;
        });

        tableHTML += `
                    </tbody>
                </table>
                <div style="margin-top: 10px; padding: 10px; background-color: #e3f2fd; border-radius: 5px;">
                    <strong>Overall Assessment:</strong><br>
                    Postural Score: ${results.overallScore}/100<br>
                    Total Deviation: ${results.totalDeviation}°<br>
                    Points Analyzed: ${measurements.length}/5 anatomical pairs
                </div>
            </div>
        `;

        return tableHTML;
    },

    generateManualAnalysisPDF() {
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            const patientName = this.getInputValue('patientName', 'Patient');
            const patientAge = this.getInputValue('patientAge', 'N/A');
            const assessmentDate = this.getInputValue('assessmentDate') ? 
                new Date(this.getInputValue('assessmentDate')).toLocaleDateString() : new Date().toLocaleDateString();
            const clinicianName = this.getInputValue('clinicianName', 'Clinician');
            
            // Header
            doc.setFontSize(20);
            doc.setTextColor(102, 126, 234);
            doc.text('Manual Postural Analysis Report', 105, 20, { align: 'center' });
            doc.setFontSize(12);
            doc.setTextColor(100);
            doc.text(`Patient: ${patientName}`, 105, 30, { align: 'center' });
            doc.text(`Age: ${patientAge} | Assessment Date: ${assessmentDate}`, 105, 38, { align: 'center' });
            doc.text(`Assessed by: ${clinicianName}`, 105, 46, { align: 'center' });

            let yPosition = 65;
            
            // Add manual analysis table
            yPosition = this.addManualMeasurementTable(doc, yPosition);
            
            // Add sections
            const clinicalSummary = this.getInputValue('clinicalSummary');
            if (clinicalSummary) {
                yPosition = this.addSectionToPDF(doc, 'CLINICAL ASSESSMENT SUMMARY', yPosition);
                yPosition = this.addTextToPDF(doc, clinicalSummary, yPosition, 170);
            }
            
            const exerciseProtocol = this.getInputValue('exerciseProtocol');
            if (exerciseProtocol) {
                yPosition = this.addSectionToPDF(doc, 'EXERCISE PROTOCOL', yPosition);
                yPosition = this.addTextToPDF(doc, exerciseProtocol, yPosition, 170);
            }
            
            const additionalNotes = this.getInputValue('additionalNotes');
            if (additionalNotes) {
                yPosition = this.addSectionToPDF(doc, 'ADDITIONAL NOTES', yPosition);
                yPosition = this.addTextToPDF(doc, additionalNotes, yPosition, 170);
            }

            const filename = `manual-posture-analysis-${patientName.replace(/\s/g, '_')}-${new Date().toISOString().split('T')[0]}.pdf`;
            doc.save(filename);
            
            console.log('Manual analysis PDF generated successfully:', filename);
            
            const statusText = document.getElementById('statusText');
            if (statusText) statusText.innerHTML = 'Report downloaded successfully!';
            
        } catch (error) {
            console.error('Error generating manual analysis PDF:', error);
            alert('Error generating PDF report. Please try again.');
        }
    },

    addManualMeasurementTable(doc, yPosition) {
        if (!window.AppState || !window.AppState.analysisResults) return yPosition;

        doc.setFontSize(14);
        doc.setTextColor(102, 126, 234);
        doc.text('HORIZONTAL DEVIATION ANALYSIS', 20, yPosition);
        yPosition += 15;

        const startX = 15;
        const colWidths = [45, 25, 25, 30, 35];
        const rowHeight = 8;
        const headers = ['Anatomical Pair', 'Deviation', 'Higher Side', 'Height Diff', 'Status'];
        
        this.drawTableRow(doc, headers, startX, yPosition, colWidths, rowHeight, true);
        yPosition += rowHeight;

        const results = window.AppState.analysisResults;
        const measurements = results.measurements || [];

        measurements.forEach((measurement, index) => {
            const row = [
                measurement.name,
                `${measurement.deviation.toFixed(1)}°`,
                measurement.higherSide,
                `${measurement.heightDifference}px`,
                measurement.status
            ];
            
            this.drawTableRow(doc, row, startX, yPosition, colWidths, rowHeight, false, index % 2 !== 0);
            yPosition += rowHeight;
        });

        // Add summary box
        yPosition += 10;
        doc.setFillColor(227, 242, 253);
        doc.rect(startX, yPosition - 5, 175, 20, 'F');
        doc.setDrawColor(200, 200, 200);
        doc.rect(startX, yPosition - 5, 175, 20, 'S');
        
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        doc.text(`Overall Postural Score: ${results.overallScore}/100`, startX + 5, yPosition + 2);
        doc.text(`Total Deviation: ${results.totalDeviation}°`, startX + 5, yPosition + 8);
        doc.text(`Points Analyzed: ${measurements.length}/5 anatomical pairs`, startX + 5, yPosition + 14);

        return yPosition + 25;
    },

    drawTableRow(doc, data, startX, y, colWidths, rowHeight, isHeader = false, isAlt = false) {
        let currentX = startX;
        
        if (isHeader) doc.setFillColor(245, 245, 245);
        else if (isAlt) doc.setFillColor(249, 249, 249);
        else doc.setFillColor(255, 255, 255);
        
        data.forEach((cell, i) => {
            doc.rect(currentX, y - rowHeight + 2, colWidths[i], rowHeight, 'F');
            doc.setDrawColor(200, 200, 200);
            doc.rect(currentX, y - rowHeight + 2, colWidths[i], rowHeight, 'S');
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(isHeader ? 8 : 7);
            const textY = y - rowHeight/2 + 1.5;
            doc.text(cell, currentX + (i === 0 ? 2 : colWidths[i]/2), textY, { align: i === 0 ? 'left' : 'center' });
            currentX += colWidths[i];
        });
    },

    addSectionToPDF(doc, title, yPosition) {
        if (yPosition > 270) { doc.addPage(); yPosition = 20; }
        doc.setFontSize(14);
        doc.setTextColor(102, 126, 234);
        doc.text(title, 20, yPosition);
        return yPosition + 10;
    },

    addTextToPDF(doc, text, yPosition, maxWidth) {
        if (!text) return yPosition;
        doc.setFontSize(9);
        doc.setTextColor(70);
        const lines = doc.splitTextToSize(text, maxWidth);
        for (let i = 0; i < lines.length; i++) {
            if (yPosition > 280) { doc.addPage(); yPosition = 20; }
            doc.text(lines[i], 20, yPosition);
            yPosition += 4.5;
        }
        return yPosition + 8;
    },

    // Utility functions
    setTextareaValue(id, value) {
        const element = document.getElementById(id);
        if (element) element.value = value;
    },

    getInputValue(id, defaultValue = '') {
        const element = document.getElementById(id);
        const value = element ? (element.value || element.textContent || '') : '';
        return value.trim() || defaultValue;
    },

    generatePatientInfoHTML() {
        const patientName = this.getInputValue('patientName', 'Patient Name');
        const patientAge = this.getInputValue('patientAge', 'Age');
        const assessmentDate = this.getInputValue('assessmentDate') ? 
            new Date(this.getInputValue('assessmentDate')).toLocaleDateString() : 
            new Date().toLocaleDateString();
        const clinicianName = this.getInputValue('clinicianName', 'Clinician Name');
        
        return `
            <div class="report-section">
                <h4>Patient Information</h4>
                <p><strong>Name:</strong> ${patientName}</p>
                <p><strong>Age:</strong> ${patientAge}</p>
                <p><strong>Assessment Date:</strong> ${assessmentDate}</p>
                <p><strong>Assessed by:</strong> ${clinicianName}</p>
            </div>
        `;
    },

    createPreviewSection(title, content) {
        return `
            <div class="report-section">
                <h4>${title}</h4>
                <pre style="white-space: pre-wrap; font-family: inherit;">${content}</pre>
            </div>
        `;
    },

    addRealtimeUpdateListeners() {
        const inputs = [
            'patientName', 'patientAge', 'assessmentDate', 'clinicianName',
            'clinicalSummary', 'exerciseProtocol', 'additionalNotes'
        ];
        
        inputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                input.addEventListener('input', () => this.generateManualAnalysisPreview());
            }
        });
    },

    handleSaveChanges() {
        this.generateManualAnalysisPreview();
        const saveBtn = document.getElementById('saveChangesBtn');
        if (saveBtn) {
            saveBtn.textContent = 'Saved!';
            saveBtn.style.background = '#28a745';
            setTimeout(() => {
                saveBtn.textContent = 'Save Changes';
                saveBtn.style.background = '';
            }, 2000);
        }
    },

    hideModal() {
        document.getElementById('pdfPreviewModal')?.classList.add('hidden');
    }
};

document.addEventListener('DOMContentLoaded', () => PDFGenerator.init());