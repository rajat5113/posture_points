// analysis-engine.js - Manual Point Analysis System (Horizontal Deviation Analysis)

const AnalysisEngine = {
    // Analyze manually marked points for horizontal deviations
    analyzeManualPoints(pointPairs) {
        console.log('Analyzing manual points:', pointPairs);
        
        if (!pointPairs || pointPairs.length === 0) {
            return { 
                measurements: [], 
                issues: ['No points marked for analysis'], 
                recommendations: ['Please mark anatomical points first'],
                overallScore: 0
            };
        }

        const measurements = [];
        const issues = [];
        const recommendations = [];
        let totalDeviation = 0;

        // Analyze each point pair for horizontal deviation
        pointPairs.forEach((pair, index) => {
            const analysis = this.analyzePairDeviation(pair);
            measurements.push(analysis);
            totalDeviation += Math.abs(analysis.deviation);

            // Generate clinical assessment based on deviation
            this.assessDeviation(analysis, issues, recommendations);
        });

        // Calculate overall postural score
        const overallScore = this.calculatePosturalScore(measurements);
        
        // Add general recommendations if deviations found
        if (issues.length > 0) {
            recommendations.push('• Consider professional postural assessment');
            recommendations.push('• Regular postural awareness exercises recommended');
        }

        const result = {
            measurements,
            issues,
            recommendations,
            overallScore,
            totalDeviation: totalDeviation.toFixed(1)
        };

        console.log('Analysis complete:', result);
        return result;
    },

    // Analyze individual point pair for horizontal deviation
    analyzePairDeviation(pair) {
        const leftPoint = pair.leftPoint;
        const rightPoint = pair.rightPoint;
        
        // Calculate horizontal deviation angle
        const deltaY = rightPoint.y - leftPoint.y;
        const deltaX = rightPoint.x - leftPoint.x;
        
        // Calculate angle from horizontal (positive = right side higher, negative = left side higher)
        const deviationAngle = Math.atan2(deltaY, Math.abs(deltaX)) * (180 / Math.PI);
        
        // Calculate the distance between points for reference
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // Determine which side is higher
        const higherSide = deltaY > 0 ? 'right' : 'left';
        const lowerSide = deltaY > 0 ? 'left' : 'right';
        
        // Clinical status based on deviation magnitude
        let status, severity;
        const absDeviation = Math.abs(deviationAngle);
        
        if (absDeviation < 2) {
            status = 'Normal';
            severity = 'normal';
        } else if (absDeviation < 5) {
            status = 'Mild deviation';
            severity = 'mild';
        } else if (absDeviation < 10) {
            status = 'Moderate deviation';
            severity = 'moderate';
        } else {
            status = 'Significant deviation';
            severity = 'severe';
        }

        return {
            name: pair.name,
            deviation: absDeviation,
            deviationAngle: deviationAngle,
            higherSide: Math.abs(deltaY) > 1 ? higherSide : 'equal',
            lowerSide: Math.abs(deltaY) > 1 ? lowerSide : 'equal',
            status: status,
            severity: severity,
            distance: distance.toFixed(1),
            leftY: leftPoint.y.toFixed(1),
            rightY: rightPoint.y.toFixed(1),
            heightDifference: Math.abs(deltaY).toFixed(1)
        };
    },

    // Assess clinical significance of deviation and generate issues/recommendations
    assessDeviation(analysis, issues, recommendations) {
        const { name, deviation, deviationAngle, higherSide, severity } = analysis;
        
        switch(severity) {
            case 'mild':
                issues.push(`${name}: Mild asymmetry detected (${deviation.toFixed(1)}° deviation, ${higherSide} side elevated)`);
                recommendations.push(`• Monitor ${name.toLowerCase()} alignment during daily activities`);
                break;
                
            case 'moderate':
                issues.push(`${name}: Moderate postural deviation (${deviation.toFixed(1)}° deviation, ${higherSide} side elevated)`);
                recommendations.push(`• Targeted ${name.toLowerCase()} alignment exercises recommended`);
                this.addSpecificRecommendations(name, higherSide, recommendations);
                break;
                
            case 'severe':
                issues.push(`${name}: Significant postural imbalance (${deviation.toFixed(1)}° deviation, ${higherSide} side elevated)`);
                recommendations.push(`• Professional assessment recommended for ${name.toLowerCase()} asymmetry`);
                recommendations.push(`• Immediate corrective exercises for ${name.toLowerCase()} alignment`);
                this.addSpecificRecommendations(name, higherSide, recommendations);
                break;
                
            default: // normal
                // No issues or recommendations needed for normal alignment
                break;
        }
    },

    // Add body part-specific recommendations
    addSpecificRecommendations(bodyPart, higherSide, recommendations) {
        switch(bodyPart.toLowerCase()) {
            case 'shoulders':
                recommendations.push(`• Strengthen ${higherSide === 'right' ? 'left' : 'right'} upper trapezius and levator scapulae`);
                recommendations.push('• Shoulder blade mobility exercises');
                recommendations.push('• Check workstation ergonomics');
                break;
                
            case 'elbows':
                recommendations.push(`• Address upper limb length discrepancy`);
                recommendations.push('• Bilateral arm strengthening exercises');
                break;
                
            case 'hips':
                recommendations.push(`• Hip stabilization exercises focusing on ${higherSide === 'right' ? 'left' : 'right'} side`);
                recommendations.push('• Consider leg length discrepancy assessment');
                recommendations.push('• Core strengthening for pelvic stability');
                break;
                
            case 'knees':
                recommendations.push(`• Quadriceps strengthening, emphasizing ${higherSide === 'right' ? 'left' : 'right'} leg`);
                recommendations.push('• Hip abductor strengthening exercises');
                recommendations.push('• Assess for lower limb biomechanical issues');
                break;
                
            case 'ankles':
                recommendations.push(`• Ankle mobility exercises for ${higherSide === 'right' ? 'left' : 'right'} side`);
                recommendations.push('• Calf muscle stretching and strengthening');
                recommendations.push('• Balance and proprioception training');
                break;
        }
    },

    // Calculate overall postural score (0-100)
    calculatePosturalScore(measurements) {
        if (measurements.length === 0) return 0;
        
        let totalScore = 0;
        
        measurements.forEach(measurement => {
            let pointScore;
            
            // Score based on deviation magnitude (higher deviation = lower score)
            if (measurement.deviation < 2) {
                pointScore = 100;
            } else if (measurement.deviation < 5) {
                pointScore = 80;
            } else if (measurement.deviation < 10) {
                pointScore = 60;
            } else if (measurement.deviation < 15) {
                pointScore = 40;
            } else {
                pointScore = 20;
            }
            
            totalScore += pointScore;
        });
        
        return Math.round(totalScore / measurements.length);
    },

    // Generate exercise protocol based on identified deviations
    generateExerciseProtocol(analysisResults) {
        if (!analysisResults || !analysisResults.measurements) {
            return {
                exercises: 'No analysis data available for exercise recommendations.',
                schedule: 'Complete postural analysis first.'
            };
        }

        const exercises = [];
        const schedule = [];
        const deviationsByBodyPart = {};

        // Group deviations by body part
        analysisResults.measurements.forEach(measurement => {
            if (measurement.severity !== 'normal') {
                deviationsByBodyPart[measurement.name.toLowerCase()] = measurement;
            }
        });

        // Generate specific exercise protocols
        let protocolNumber = 1;

        if (deviationsByBodyPart.shoulders) {
            const deviation = deviationsByBodyPart.shoulders;
            exercises.push(`${protocolNumber}. Shoulder Alignment Protocol:`);
            exercises.push(`   Scapular wall slides: 3 sets x 12 reps`);
            exercises.push(`   Unilateral shoulder blade squeezes (emphasize ${deviation.higherSide === 'right' ? 'left' : 'right'} side): 3 sets x 10 reps`);
            exercises.push(`   Cross-body shoulder stretches: Hold 30 seconds each side`);
            schedule.push('Shoulder exercises: Daily, 2 times per day');
            protocolNumber++;
        }

        if (deviationsByBodyPart.hips) {
            const deviation = deviationsByBodyPart.hips;
            exercises.push(`${protocolNumber}. Hip Stabilization Protocol:`);
            exercises.push(`   Single-leg glute bridges (emphasize ${deviation.higherSide === 'right' ? 'left' : 'right'} side): 3 sets x 8 reps each`);
            exercises.push(`   Clamshells: 3 sets x 12 reps each side`);
            exercises.push(`   Standing hip abduction: 3 sets x 10 reps each side`);
            schedule.push('Hip exercises: 5 days per week');
            protocolNumber++;
        }

        if (deviationsByBodyPart.knees) {
            exercises.push(`${protocolNumber}. Knee Alignment Protocol:`);
            exercises.push(`   Single-leg quarter squats: 3 sets x 8 reps each leg`);
            exercises.push(`   Straight leg raises: 3 sets x 10 reps each leg`);
            exercises.push(`   Side-lying leg lifts: 3 sets x 12 reps each side`);
            schedule.push('Knee exercises: 4 days per week');
            protocolNumber++;
        }

        if (deviationsByBodyPart.ankles) {
            exercises.push(`${protocolNumber}. Ankle Stability Protocol:`);
            exercises.push(`   Single-leg balance holds: 3 sets x 30 seconds each leg`);
            exercises.push(`   Calf raises (bilateral and unilateral): 3 sets x 12 reps`);
            exercises.push(`   Ankle alphabet: 2 sets each foot`);
            schedule.push('Ankle exercises: Daily');
            protocolNumber++;
        }

        // Add general postural exercises if multiple deviations exist
        if (Object.keys(deviationsByBodyPart).length > 2) {
            exercises.push(`${protocolNumber}. General Postural Correction:`);
            exercises.push(`   Wall posture holds: 3 sets x 30 seconds`);
            exercises.push(`   Cat-cow stretches: 2 sets x 10 reps`);
            exercises.push(`   Postural awareness breaks: Every 30 minutes during sitting`);
            schedule.push('General postural exercises: 2-3 times daily');
        }

        if (exercises.length === 0) {
            exercises.push('Excellent postural alignment detected!');
            exercises.push('Maintenance recommendations:');
            exercises.push(' Continue regular physical activity');
            exercises.push(' Maintain awareness of posture during daily activities');
            schedule.push('Maintenance routine: 2-3 times per week');
        }

        return {
            exercises: exercises.join('\n'),
            schedule: schedule.join('\n')
        };
    },

    // Utility function to convert degrees to severity description
    getDeviationSeverity(degrees) {
        const abs = Math.abs(degrees);
        if (abs < 2) return { level: 'Normal', color: '#28a745' };
        if (abs < 5) return { level: 'Mild', color: '#ffc107' };
        if (abs < 10) return { level: 'Moderate', color: '#fd7e14' };
        return { level: 'Severe', color: '#dc3545' };
    }
};

console.log('Manual Analysis Engine module loaded');