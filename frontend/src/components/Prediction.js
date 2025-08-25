import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Prediction = ({ userId, onRefresh }) => {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeChart, setActiveChart] = useState('trend');

  const fetchPrediction = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log(`Fetching prediction for user ${userId}`);
      
      const response = await expenseAPI.getPrediction(userId);
      console.log('Prediction response:', response.data);
      
      setPrediction(response.data);
    } catch (err) {
      console.error('Error fetching prediction:', err);
      setError(err.response?.data?.message || err.message || 'Failed to fetch prediction');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchPrediction();
    }
  }, [userId]);

  const formatRupees = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const getConfidenceColor = (confidence) => {
    const colors = {
      'high': '#48bb78',
      'medium': '#ed8936', 
      'low': '#f6ad55',
      'none': '#a0aec0',
      'error': '#e53e3e'
    };
    return colors[confidence] || '#a0aec0';
  };

  const getConfidenceIcon = (confidence) => {
    const icons = {
      'high': '🎯',
      'medium': '📊',
      'low': '⚠️',
      'none': '📝',
      'error': '❌'
    };
    return icons[confidence] || '🤖';
  };

  const handleRefresh = () => {
    fetchPrediction();
    if (onRefresh) onRefresh();
  };

  // Chart configurations
  const getTrendChartData = () => {
    if (!prediction?.analytics?.weekly_trend) return null;
    
    const data = prediction.analytics.weekly_trend;
    return {
      labels: data.map(item => item.week),
      datasets: [
        {
          label: 'Weekly Spending (₹)',
          data: data.map(item => item.amount),
          borderColor: '#4299e1',
          backgroundColor: 'rgba(66, 153, 225, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
        },
        {
          label: 'Predicted Next Week (₹)',
          data: [...data.map(() => null), prediction.prediction / 4], // Rough weekly estimate
          borderColor: '#ed8936',
          backgroundColor: 'rgba(237, 137, 54, 0.1)',
          borderWidth: 2,
          borderDash: [5, 5],
          fill: false,
        }
      ],
    };
  };

  const getCategoryChartData = () => {
    if (!prediction?.analytics?.category_breakdown) return null;
    
    const categories = Object.keys(prediction.analytics.category_breakdown);
    const amounts = Object.values(prediction.analytics.category_breakdown);
    
    const colors = [
      '#ff6384', '#36a2eb', '#cc65fe', '#ffce56', 
      '#4bc0c0', '#9966ff', '#ff9f40', '#ff6384'
    ];
    
    return {
      labels: categories,
      datasets: [
        {
          data: amounts,
          backgroundColor: colors.slice(0, categories.length),
          borderColor: colors.slice(0, categories.length).map(color => color.replace('0.8', '1')),
          borderWidth: 2,
        },
      ],
    };
  };

  const getMonthlyComparisonData = () => {
    if (!prediction?.analytics?.monthly_comparison) return null;
    
    const data = prediction.analytics.monthly_comparison.reverse();
    return {
      labels: data.map(item => item.month),
      datasets: [
        {
          label: 'Monthly Spending (₹)',
          data: data.map(item => item.amount),
          backgroundColor: [
            'rgba(255, 99, 132, 0.8)',
            'rgba(54, 162, 235, 0.8)',
            'rgba(255, 205, 86, 0.8)',
          ],
          borderColor: [
            'rgba(255, 99, 132, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 205, 86, 1)',
          ],
          borderWidth: 2,
        },
      ],
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'white',
          font: { size: 12 }
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${formatRupees(context.parsed.y || context.parsed)}`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { 
          color: 'white',
          callback: function(value) {
            return formatRupees(value);
          }
        },
        grid: { color: 'rgba(255,255,255,0.1)' }
      },
      x: {
        ticks: { color: 'white' },
        grid: { color: 'rgba(255,255,255,0.1)' }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: 'white',
          font: { size: 11 }
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.label}: ${formatRupees(context.parsed)}`;
          }
        }
      }
    }
  };

  return (
    <div 
      className={`card prediction-card ${prediction?.confidence === 'error' ? 'prediction-error' : ''}`}
      style={{ 
        background: prediction?.confidence === 'error' 
          ? 'linear-gradient(135deg, #e53e3e, #c53030)' 
          : 'linear-gradient(135deg, #4299e1, #3182ce)',
        color: 'white',
        position: 'relative',
        minHeight: '400px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '1.2rem' }}>🤖 AI Prediction</h3>
        <button
          onClick={handleRefresh}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            color: 'white',
            cursor: 'pointer',
            fontSize: '14px',
            transition: 'all 0.2s ease'
          }}
          onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.3)'}
          onMouseOut={(e) => e.target.style.background = 'rgba(255,255,255,0.2)'}
          title="Refresh prediction"
        >
          🔄
        </button>
      </div>
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🔮</div>
          <p>Analyzing your spending patterns...</p>
          <div style={{ 
            width: '60%', 
            height: '4px', 
            background: 'rgba(255,255,255,0.3)', 
            borderRadius: '2px',
            margin: '20px auto',
            overflow: 'hidden',
            position: 'relative'
          }}>
            <div style={{
              width: '100%',
              height: '100%',
              background: 'white',
              borderRadius: '2px',
              animation: 'shimmer 1.5s ease-in-out infinite',
              transform: 'translateX(-100%)'
            }}></div>
          </div>
        </div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>❌</div>
          <h2 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
            Prediction Error
          </h2>
          <p style={{ fontSize: '0.9rem', opacity: 0.9, lineHeight: '1.4' }}>
            {error}
          </p>
        </div>
      ) : prediction ? (
        <div>
          {/* Main Prediction Display */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '2.8rem', marginBottom: '8px', fontWeight: 'bold' }}>
              {formatRupees(prediction.prediction)}
            </div>
            <p style={{ fontSize: '1.1rem', marginBottom: '12px', opacity: 0.95 }}>
              Next 30 days prediction
            </p>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              marginBottom: '8px'
            }}>
              <span style={{ 
                background: getConfidenceColor(prediction.confidence),
                padding: '4px 12px',
                borderRadius: '16px',
                fontSize: '0.8rem',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                {getConfidenceIcon(prediction.confidence)} 
                {prediction.confidence?.toUpperCase()} CONFIDENCE
              </span>
            </div>
          </div>

          {/* Chart Navigation */}
          {prediction.analytics && Object.keys(prediction.analytics.category_breakdown || {}).length > 0 && (
            <>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                marginBottom: '16px',
                gap: '8px',
                flexWrap: 'wrap'
              }}>
                {['trend', 'category', 'monthly'].map((chart) => (
                  <button
                    key={chart}
                    onClick={() => setActiveChart(chart)}
                    style={{
                      background: activeChart === chart ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)',
                      border: 'none',
                      borderRadius: '20px',
                      padding: '6px 12px',
                      color: 'white',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {chart === 'trend' && '📈 Trend'}
                    {chart === 'category' && '🥧 Categories'}
                    {chart === 'monthly' && '📅 Monthly'}
                  </button>
                ))}
              </div>

              {/* Chart Display */}
              <div style={{ height: '200px', marginBottom: '16px' }}>
                {activeChart === 'trend' && getTrendChartData() && (
                  <Line data={getTrendChartData()} options={chartOptions} />
                )}
                {activeChart === 'category' && getCategoryChartData() && (
                  <Doughnut data={getCategoryChartData()} options={doughnutOptions} />
                )}
                {activeChart === 'monthly' && getMonthlyComparisonData() && (
                  <Bar data={getMonthlyComparisonData()} options={chartOptions} />
                )}
              </div>
            </>
          )}

          {/* Message */}
          <div style={{ 
            background: 'rgba(255,255,255,0.15)', 
            borderRadius: '12px', 
            padding: '12px',
            backdropFilter: 'blur(10px)',
            textAlign: 'center'
          }}>
            <p style={{ 
              fontSize: '0.85rem', 
              lineHeight: '1.4', 
              opacity: 0.95,
              margin: 0
            }}>
              {prediction.message}
            </p>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
          <p>No prediction available</p>
        </div>
      )}
      
      <style jsx>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default Prediction;
