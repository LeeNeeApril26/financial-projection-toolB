/**
 * Main Application Logic
 * Handles user input, runs simulations, and displays results
 */

// Global variables
let monteCarloEngine;
let portfolioChart;
let withdrawalChart;

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    monteCarloEngine = new MonteCarloEngine();
    initializeEventListeners();
    updateAllocationTotal();
});

/**
 * Initialize event listeners
 */
function initializeEventListeners() {
    const form = document.getElementById('portfolioForm');
    const allocationInputs = ['stockAllocation', 'bondAllocation', 'cashAllocation'];

    // Form submission
    form.addEventListener('submit', handleFormSubmit);

    // Historical example button
    const historicalBtn = document.getElementById('historicalBtn');
    if (historicalBtn) {
        historicalBtn.addEventListener('click', handleHistoricalExample);
    }

    // Real-time allocation total update
    allocationInputs.forEach(inputId => {
        document.getElementById(inputId).addEventListener('input', updateAllocationTotal);
    });
}

/**
 * Update allocation total display
 */
function updateAllocationTotal() {
    const usStock = parseFloat(document.getElementById('usStockAllocation').value) || 0;
    const intlStock = parseFloat(document.getElementById('intlStockAllocation').value) || 0;
    const bond = parseFloat(document.getElementById('bondAllocation').value) || 0;
    const cash = parseFloat(document.getElementById('cashAllocation').value) || 0;
    
    const total = usStock + intlStock + bond + cash;
    document.getElementById('totalAllocation').textContent = total.toFixed(0);
    
    const warning = document.getElementById('allocationWarning');
    if (Math.abs(total - 100) > 0.01) {
        warning.classList.remove('hidden');
    } else {
        warning.classList.add('hidden');
    }
}

/**
 * Handle form submission
 */
async function handleFormSubmit(event) {
    event.preventDefault();

    // Get form values
    const initialAmount = parseFloat(document.getElementById('initialAmount').value);
    const usStockAlloc = parseFloat(document.getElementById('usStockAllocation').value) / 100;
    const intlStockAlloc = parseFloat(document.getElementById('intlStockAllocation').value) / 100;
    const bondAlloc = parseFloat(document.getElementById('bondAllocation').value) / 100;
    const cashAlloc = parseFloat(document.getElementById('cashAllocation').value) / 100;
    const withdrawalRate = parseFloat(document.getElementById('withdrawalRate').value);

    // Validate inputs
    if (!validateInputs(initialAmount, usStockAlloc, intlStockAlloc, bondAlloc, cashAlloc)) {
        return;
    }

    // Show loading indicator
    showLoading();

    // Run simulations (with small delay to allow UI to update)
    setTimeout(() => {
        try {
            const results = monteCarloEngine.runSimulations(
                initialAmount,
                usStockAlloc,
                intlStockAlloc,
                bondAlloc,
                cashAlloc,
                withdrawalRate
            );

            // Display results
            displayResults(results);
            
            // Hide loading, show results
            hideLoading();
            showResults();
        } catch (error) {
            console.error('Simulation error:', error);
            alert('An error occurred during simulation. Please try again.');
            hideLoading();
        }
    }, 100);
}

/**
 * Handle historical example button click
 */
function handleHistoricalExample() {
    // Get current form values
    const initialAmount = parseFloat(document.getElementById('initialAmount').value);
    const usStockAlloc = parseFloat(document.getElementById('usStockAllocation').value) / 100;
    const intlStockAlloc = parseFloat(document.getElementById('intlStockAllocation').value) / 100;
    const bondAlloc = parseFloat(document.getElementById('bondAllocation').value) / 100;
    const cashAlloc = parseFloat(document.getElementById('cashAllocation').value) / 100;
    const withdrawalRate = parseFloat(document.getElementById('withdrawalRate').value);

    // Validate inputs
    if (!validateInputs(initialAmount, usStockAlloc, intlStockAlloc, bondAlloc, cashAlloc)) {
        return;
    }

    // Show loading indicator
    showLoading();

    // Run historical backtest
    setTimeout(() => {
        try {
            const historicalResult = HistoricalData.runHistoricalBacktest(
                initialAmount,
                usStockAlloc,
                intlStockAlloc,
                bondAlloc,
                cashAlloc,
                withdrawalRate
            );

            // Display historical results
            displayHistoricalResults(historicalResult, initialAmount, withdrawalRate);
            
            // Hide loading, show results
            hideLoading();
            showResults();
        } catch (error) {
            console.error('Historical backtest error:', error);
            alert('An error occurred during historical backtest. Please try again.');
            hideLoading();
        }
    }, 100);
}

/**
 * Validate user inputs
 */
function validateInputs(initialAmount, usStockAlloc, intlStockAlloc, bondAlloc, cashAlloc) {
    if (initialAmount <= 0) {
        alert('Initial portfolio amount must be greater than 0');
        return false;
    }

    const totalAlloc = usStockAlloc + intlStockAlloc + bondAlloc + cashAlloc;
    if (Math.abs(totalAlloc - 1.0) > 0.01) {
        alert('Asset allocations must sum to 100%');
        return false;
    }

    if (usStockAlloc < 0 || intlStockAlloc < 0 || bondAlloc < 0 || cashAlloc < 0) {
        alert('Allocations cannot be negative');
        return false;
    }

    return true;
}

/**
 * Display simulation results
 */
function displayResults(results) {
    // Display success rate
    displaySuccessRate(results);

    // Display key statistics
    displayKeyStatistics(results);

    // Display percentile details
    displayPercentileDetails(results);

    // Create charts
    createPortfolioChart(results);
    createWithdrawalChart(results);
}

/**
 * Display historical backtest results
 */
function displayHistoricalResults(result, initialAmount) {
    // Calculate success rate (100% if succeeded, 0% if failed)
    const successRate = result.success ? 100 : 0;
    const interpretation = {
        text: result.success 
            ? 'Historical backtest from ' + result.startYear + '-' + result.endYear + ' shows portfolio survived with dynamic 4% withdrawals.'
            : 'Historical backtest from ' + result.startYear + '-' + result.endYear + ' shows portfolio would have been depleted.',
        color: result.success ? 'success-high' : 'success-low'
    };

    // Update success rate display
    document.getElementById('successRate').textContent = successRate + '%';
    document.getElementById('successDetails').textContent = 
        'Historical backtest using actual market data from ' + result.startYear + ' to ' + result.endYear + ' (' + result.totalYears + ' years)';

    // Update success bar
    const successBar = document.getElementById('successBarFill');
    successBar.style.width = successRate + '%';

    // Update interpretation
    document.getElementById('successInterpretation').textContent = interpretation.text;

    // Update color scheme
    const successCard = document.querySelector('.success-rate-card');
    successCard.classList.remove('success-high', 'success-moderate', 'success-low');
    successCard.classList.add(interpretation.color);

    // Display key statistics
    document.getElementById('year1Withdrawal').textContent = 
        formatCurrency(initialAmount * 0.04);
    
    document.getElementById('medianFinal').textContent = 
        formatCurrency(result.finalValue);
    
    document.getElementById('percentile75').textContent = 
        formatCurrency(result.finalValue);
    
    document.getElementById('percentile25').textContent = 
        formatCurrency(result.finalValue);

    // Display percentile details (all same for single historical run)
    document.getElementById('percentile10').textContent = 
        formatCurrency(result.finalValue);
    
    document.getElementById('percentile25Detail').textContent = 
        formatCurrency(result.finalValue);
    
    document.getElementById('percentile50').textContent = 
        formatCurrency(result.finalValue);
    
    document.getElementById('percentile75Detail').textContent = 
        formatCurrency(result.finalValue);
    
    document.getElementById('percentile90').textContent = 
        formatCurrency(result.finalValue);

    // Create historical charts
    createHistoricalPortfolioChart(result);
    createHistoricalWithdrawalChart(result);
}

/**
 * Display success rate
 */
function displaySuccessRate(results) {
    const successRate = results.successRate.toFixed(1);
    const interpretation = monteCarloEngine.getSuccessInterpretation(results.successRate);

    // Update success rate display
    document.getElementById('successRate').textContent = successRate + '%';
    document.getElementById('successDetails').textContent = 
        results.successCount + ' out of 1000 simulations maintained positive balance for 30 years';

    // Update success bar
    const successBar = document.getElementById('successBarFill');
    successBar.style.width = successRate + '%';

    // Update interpretation
    document.getElementById('successInterpretation').textContent = interpretation.text;

    // Update color scheme
    const successCard = document.querySelector('.success-rate-card');
    successCard.classList.remove('success-high', 'success-moderate', 'success-low');
    successCard.classList.add(interpretation.color);
}

/**
 * Display key statistics
 */
function displayKeyStatistics(results) {
    document.getElementById('year1Withdrawal').textContent = 
        formatCurrency(results.year1Withdrawal);
    
    document.getElementById('medianFinal').textContent = 
        formatCurrency(results.percentiles.p50);
    
    document.getElementById('percentile75').textContent = 
        formatCurrency(results.percentiles.p75);
    
    document.getElementById('percentile25').textContent = 
        formatCurrency(results.percentiles.p25);
}

/**
 * Display percentile details
 */
function displayPercentileDetails(results) {
    document.getElementById('percentile10').textContent = 
        formatCurrency(results.percentiles.p10);
    
    document.getElementById('percentile25Detail').textContent = 
        formatCurrency(results.percentiles.p25);
    
    document.getElementById('percentile50').textContent = 
        formatCurrency(results.percentiles.p50);
    
    document.getElementById('percentile75Detail').textContent = 
        formatCurrency(results.percentiles.p75);
    
    document.getElementById('percentile90').textContent = 
        formatCurrency(results.percentiles.p90);
}

/**
 * Create portfolio value projection chart
 */
function createPortfolioChart(results) {
    const ctx = document.getElementById('portfolioChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (portfolioChart) {
        portfolioChart.destroy();
    }

    const years = Array.from({length: 31}, (_, i) => i);
    
    portfolioChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years,
            datasets: [
                {
                    label: '90th Percentile',
                    data: results.percentilePaths.p90,
                    borderColor: 'rgba(102, 126, 234, 0.3)',
                    backgroundColor: 'rgba(102, 126, 234, 0.05)',
                    borderWidth: 1,
                    fill: '+1',
                    pointRadius: 0,
                    tension: 0.4
                },
                {
                    label: '75th Percentile',
                    data: results.percentilePaths.p75,
                    borderColor: 'rgba(102, 126, 234, 0.5)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    fill: '+1',
                    pointRadius: 0,
                    tension: 0.4
                },
                {
                    label: 'Median (50th)',
                    data: results.percentilePaths.p50,
                    borderColor: 'rgba(102, 126, 234, 1)',
                    backgroundColor: 'rgba(102, 126, 234, 0.2)',
                    borderWidth: 3,
                    fill: '+1',
                    pointRadius: 0,
                    tension: 0.4
                },
                {
                    label: '25th Percentile',
                    data: results.percentilePaths.p25,
                    borderColor: 'rgba(231, 76, 60, 0.5)',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    borderWidth: 2,
                    fill: '+1',
                    pointRadius: 0,
                    tension: 0.4
                },
                {
                    label: '10th Percentile',
                    data: results.percentilePaths.p10,
                    borderColor: 'rgba(231, 76, 60, 0.7)',
                    backgroundColor: 'rgba(231, 76, 60, 0.05)',
                    borderWidth: 1,
                    fill: 'origin',
                    pointRadius: 0,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Year'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Portfolio Value ($)'
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + (value / 1000000).toFixed(1) + 'M';
                        }
                    },
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * Create historical portfolio chart
 */
function createHistoricalPortfolioChart(result) {
    const ctx = document.getElementById('portfolioChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (portfolioChart) {
        portfolioChart.destroy();
    }

    const years = Array.from({length: result.yearlyValues.length}, (_, i) => result.startYear + i);
    
    portfolioChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years,
            datasets: [
                {
                    label: 'Historical Portfolio Value',
                    data: result.yearlyValues,
                    borderColor: 'rgba(46, 204, 113, 1)',
                    backgroundColor: 'rgba(46, 204, 113, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                title: {
                    display: true,
                    text: 'Actual Historical Performance (' + result.startYear + '-' + result.endYear + ')'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Portfolio Value: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Year'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Portfolio Value ($)'
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + (value / 1000000).toFixed(1) + 'M';
                        }
                    },
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * Create withdrawal amounts chart
 */
function createWithdrawalChart(results) {
    const ctx = document.getElementById('withdrawalChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (withdrawalChart) {
        withdrawalChart.destroy();
    }

    const years = Array.from({length: 30}, (_, i) => i + 1);
    
    withdrawalChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years,
            datasets: [
                {
                    label: 'Median Annual Withdrawal',
                    data: results.medianWithdrawals,
                    borderColor: 'rgba(46, 204, 113, 1)',
                    backgroundColor: 'rgba(46, 204, 113, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    pointRadius: 2,
                    pointHoverRadius: 5,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Withdrawal: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Year'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Withdrawal Amount ($)'
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + (value / 1000).toFixed(0) + 'K';
                        }
                    },
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * Create historical withdrawal chart
 */
function createHistoricalWithdrawalChart(result) {
    const ctx = document.getElementById('withdrawalChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (withdrawalChart) {
        withdrawalChart.destroy();
    }

    const years = Array.from({length: result.yearlyWithdrawals.length}, (_, i) => result.startYear + i + 1);
    
    withdrawalChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years,
            datasets: [
                {
                    label: 'Historical Annual Withdrawal',
                    data: result.yearlyWithdrawals,
                    borderColor: 'rgba(102, 126, 234, 1)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                title: {
                    display: true,
                    text: 'Actual Withdrawal Amounts (' + result.startYear + '-' + result.endYear + ')'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const yearData = result.yearlyReturns[context.dataIndex];
                            return [
                                'Withdrawal: ' + formatCurrency(context.parsed.y),
                                'Portfolio Return: ' + (yearData.return * 100).toFixed(2) + '%',
                                'Stock Return: ' + (yearData.stockReturn * 100).toFixed(2) + '%',
                                'Bond Return: ' + (yearData.bondReturn * 100).toFixed(2) + '%'
                            ];
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Year'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Withdrawal Amount ($)'
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + (value / 1000).toFixed(0) + 'K';
                        }
                    },
                    beginAtZero: true
                }
            }
        }
    });
}

/**
 * Format number as currency
 */
function formatCurrency(value) {
    if (value >= 1000000) {
        return '$' + (value / 1000000).toFixed(2) + 'M';
    } else if (value >= 1000) {
        return '$' + (value / 1000).toFixed(0) + 'K';
    } else {
        return '$' + value.toFixed(0);
    }
}

/**
 * Show loading indicator
 */
function showLoading() {
    document.getElementById('loadingIndicator').classList.remove('hidden');
    document.getElementById('resultsSection').classList.add('hidden');
    document.getElementById('calculateBtn').disabled = true;
    const historicalBtn = document.getElementById('historicalBtn');
    if (historicalBtn) {
        historicalBtn.disabled = true;
    }
}

/**
 * Hide loading indicator
 */
function hideLoading() {
    document.getElementById('loadingIndicator').classList.add('hidden');
    document.getElementById('calculateBtn').disabled = false;
    const historicalBtn = document.getElementById('historicalBtn');
    if (historicalBtn) {
        historicalBtn.disabled = false;
    }
}

/**
 * Show results section
 */
function showResults() {
    document.getElementById('resultsSection').classList.remove('hidden');
    
    // Smooth scroll to results
    document.getElementById('resultsSection').scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
    });
}

// Made with Bob
