import React, { useState } from 'react';
import './App.css';

export default function App() {
  const [entries, setEntries] = useState(
    Array.from({ length: 7 }, () => ({ water: '', headache: '0' }))
  );
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const inputBase =
    'w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm';

  const handleChange = (index, field, value) => {
    setEntries((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    // Keep only days where both values are entered
    const cleaned = entries
      .map((d, i) => ({
        day: i + 1,
        water: Number(d.water),
        headache: Number(d.headache),
      }))
      .filter(
        (d) =>
          !Number.isNaN(d.water) &&
          d.water > 0 &&
          !Number.isNaN(d.headache) &&
          d.headache >= 0
      );

    if (cleaned.length < 4) {
      setError('Please fill at least 4 days with water and headache data.');
      return;
    }

    const waterArr = cleaned.map((d) => d.water);
    const headacheArr = cleaned.map((d) => d.headache);

    const avgWater = average(waterArr);
    const avgHeadache = average(headacheArr);

    const r = pearsonCorrelation(waterArr, headacheArr);
    const patternLabel = interpretCorrelation(r);

    // How often headaches happened on low-water days
    const lowWaterThreshold = avgWater * 0.9; // 10% below average
    const lowWaterDays = cleaned.filter((d) => d.water < lowWaterThreshold);
    const lowWaterWithHeadache = lowWaterDays.filter((d) => d.headache > 0);

    const lowWaterStat =
      lowWaterDays.length > 0
        ? {
            totalLow: lowWaterDays.length,
            withHeadache: lowWaterWithHeadache.length,
            pct: (
              (lowWaterWithHeadache.length / lowWaterDays.length) *
              100
            ).toFixed(0),
          }
        : null;

    setResult({
      daysUsed: cleaned.length,
      avgWater: avgWater.toFixed(2),
      avgHeadache: avgHeadache.toFixed(2),
      correlation: r !== null ? r.toFixed(2) : null,
      patternLabel,
      lowWaterStat,
    });
  };

  const average = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

  const pearsonCorrelation = (xs, ys) => {
    if (xs.length !== ys.length || xs.length === 0) return null;

    const n = xs.length;
    const meanX = average(xs);
    const meanY = average(ys);

    let num = 0;
    let denX = 0;
    let denY = 0;

    for (let i = 0; i < n; i++) {
      const dx = xs[i] - meanX;
      const dy = ys[i] - meanY;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    }

    if (denX === 0 || denY === 0) return null; // no variation

    return num / Math.sqrt(denX * denY);
  };

  const interpretCorrelation = (r) => {
    if (r === null) {
      return {
        title: 'Not enough variation to detect a pattern',
        text: 'Values are almost the same each day, so a correlation is not meaningful here.',
      };
    }

    // We expect a NEGATIVE correlation if “more water → fewer headaches”.
    if (r <= -0.5) {
      return {
        title: 'Strong inverse relationship',
        text: 'On days with higher water intake, headaches tended to be noticeably lower. This suggests a possible link – but does not prove causation.',
      };
    }
    if (r <= -0.2) {
      return {
        title: 'Possible inverse relationship',
        text: 'There is a moderate pattern where more water often lines up with fewer headaches. It may be worth keeping this habit and tracking longer.',
      };
    }
    if (r < 0.2) {
      return {
        title: 'No clear linear relationship',
        text: 'Water intake and headache severity do not show a strong day-to-day pattern in this data. Other factors may be more important.',
      };
    }
    if (r < 0.5) {
      return {
        title: 'Possible direct relationship',
        text: 'Higher water sometimes lines up with more headaches in this log. This could be coincidence or driven by other factors (sleep, stress, caffeine, etc.).',
      };
    }
    return {
      title: 'Strong direct relationship',
      text: 'Days with more water also had more headaches in this log. This is unusual and likely influenced by other factors – talk to a health professional if concerned.',
    };
  };

  return (
    <div className='min-h-screen bg-gray-100 flex justify-center py-10 px-4'>
      <div className='w-full max-w-md h-fit bg-white shadow-md rounded-xl p-6'>
        <h2 className='text-2xl font-semibold text-center mb-2'>
          Hydration &amp; Headache Correlation Tracker
        </h2>
        <p className='text-gray-500 text-sm text-center mb-5'>
          Log a week of water intake and headache severity to see if
          there&apos;s a possible pattern. Educational use only – not medical
          advice.
        </p>

        {/* FORM */}
        <form onSubmit={handleSubmit} className='space-y-4'>
          <div className='space-y-2 max-h-[340px] overflow-y-auto pr-1'>
            {entries.map((entry, index) => (
              <div
                key={index}
                className='border border-gray-200 rounded-lg p-2'
              >
                <p className='text-xs font-semibold text-gray-700 mb-1'>
                  Day {index + 1}
                </p>
                <div className='grid grid-cols-2 gap-3'>
                  <div className='space-y-1'>
                    <label className='text-xs font-medium block'>
                      Water (liters)
                    </label>
                    <input
                      className={inputBase + ' text-xs'}
                      type='number'
                      step='0.1'
                      placeholder='e.g. 2.0'
                      value={entry.water}
                      onChange={(e) =>
                        handleChange(index, 'water', e.target.value)
                      }
                    />
                  </div>
                  <div className='space-y-1'>
                    <label className='text-xs font-medium block'>
                      Headache severity (0–3)
                    </label>
                    <select
                      className={inputBase + ' text-xs'}
                      value={entry.headache}
                      onChange={(e) =>
                        handleChange(index, 'headache', e.target.value)
                      }
                    >
                      <option value='0'>0 – No headache</option>
                      <option value='1'>1 – Mild</option>
                      <option value='2'>2 – Moderate</option>
                      <option value='3'>3 – Severe</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className='text-[11px] text-gray-400'>
            Tip: Fill as many days as you can (at least 4). More variation gives
            a more meaningful pattern.
          </p>

          <button
            type='submit'
            className='w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-sm transition'
          >
            Analyze hydration &amp; headache pattern
          </button>
        </form>

        {/* ERROR */}
        {error && (
          <p className='mt-4 bg-red-100 text-red-600 p-3 rounded-lg text-sm'>
            {error}
          </p>
        )}

        {/* RESULT */}
        {result && (
          <div className='bg-gray-50 p-4 rounded-lg shadow-inner mt-6'>
            <h3 className='text-lg font-medium mb-2'>
              Pattern Summary (last {result.daysUsed} days)
            </h3>

            <p className='text-sm text-gray-700'>
              Average water: <strong>{result.avgWater} L / day</strong>
            </p>
            <p className='text-sm text-gray-700'>
              Average headache severity:{' '}
              <strong>{result.avgHeadache} / 3</strong>
            </p>

            {result.correlation !== null && (
              <p className='text-sm text-gray-700 mt-2'>
                Correlation score (water vs. headache):{' '}
                <strong>{result.correlation}</strong>
              </p>
            )}

            <hr className='my-3' />

            <p className='text-sm font-semibold text-gray-800'>
              {result.patternLabel.title}
            </p>
            <p className='text-xs text-gray-600 mt-1'>
              {result.patternLabel.text}
            </p>

            {result.lowWaterStat && (
              <div className='mt-3 text-xs text-gray-700'>
                <p className='font-semibold mb-1'>On low-water days:</p>
                <p>
                  Days with below-average water:{' '}
                  <strong>{result.lowWaterStat.totalLow}</strong>
                </p>
                <p>
                  Those days with headaches:{' '}
                  <strong>
                    {result.lowWaterStat.withHeadache} (
                    {result.lowWaterStat.pct}%)
                  </strong>
                </p>
              </div>
            )}

            <p className='text-[11px] text-gray-400 mt-3'>
              This tool can only show simple patterns in your self-tracked data.
              Headaches are complex and can be affected by sleep, stress,
              hormones, medications, vision, posture, and many other factors.
              Always talk to a medical professional for persistent or severe
              headaches.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
