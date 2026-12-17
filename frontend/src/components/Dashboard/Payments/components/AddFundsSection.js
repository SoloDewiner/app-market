import React from 'react';
import { FiDollarSign, FiInfo } from 'react-icons/fi';
import NumberInput from '../../../common/NumberInput/NumberInput';
import Hint from '../../../common/Hint/Hint';

const AddFundsSection = ({ fundAmount, handleAmountChange, handleAddFunds }) => {
  return (
    <div className="stat-compact add-funds-compact">
      <NumberInput
        value={fundAmount}
        onChange={handleAmountChange}
        min={5}
        max={1000}
        step={1}
        label="$"
        labelPosition="left"
        className="compact"
      />
      <button 
        className="btn-add-funds-compact"
        onClick={handleAddFunds}
        disabled={fundAmount < 5 || fundAmount > 1000}
        title="Add funds to your account"
      >
        <FiDollarSign size={14} />
        Add Funds
      </button>
      <Hint text="Minimum: $5.00 • Maximum: $1,000.00 • Payment via cryptocurrency" position="bottom">
        <div className="hint-icon">
          <FiInfo size={14} />
        </div>
      </Hint>
    </div>
  );
};

export default AddFundsSection;
