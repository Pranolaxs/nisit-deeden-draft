'use client';

import React from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'tel' | 'date' | 'textarea' | 'select' | 'checkbox' | 'file';
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  accept?: string;
  helpText?: string;
}

interface DynamicFormProps {
  fields: FormField[];
  values: Record<string, any>;
  onChange: (name: string, value: any) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
}

export function DynamicForm({ fields, values, onChange, errors = {}, disabled = false }: DynamicFormProps) {
  const renderField = (field: FormField) => {
    const error = errors[field.name];
    const value = values[field.name] || '';

    switch (field.type) {
      case 'textarea':
        return (
          <div key={field.name} className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <textarea
              name={field.name}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              required={field.required}
              rows={4}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                error ? 'border-red-500' : 'border-gray-300'
              } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            />
            {field.helpText && <p className="text-xs text-gray-500">{field.helpText}</p>}
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>
        );

      case 'select':
        return (
          <div key={field.name}>
            <Select
              label={field.label}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              options={[
                { value: '', label: `เลือก${field.label}` },
                ...(field.options || []),
              ]}
              required={field.required}
              disabled={disabled}
              error={error}
            />
            {field.helpText && <p className="text-xs text-gray-500 mt-1">{field.helpText}</p>}
          </div>
        );

      case 'checkbox':
        return (
          <div key={field.name} className="space-y-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name={field.name}
                checked={!!value}
                onChange={(e) => onChange(field.name, e.target.checked)}
                disabled={disabled}
                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span className="text-sm text-gray-700">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </span>
            </label>
            {field.helpText && <p className="text-xs text-gray-500 ml-6">{field.helpText}</p>}
            {error && <p className="text-xs text-red-500 ml-6">{error}</p>}
          </div>
        );

      case 'file':
        return (
          <div key={field.name} className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="file"
              name={field.name}
              onChange={(e) => onChange(field.name, e.target.files?.[0])}
              accept={field.accept}
              disabled={disabled}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                error ? 'border-red-500' : 'border-gray-300'
              } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            />
            {field.helpText && <p className="text-xs text-gray-500">{field.helpText}</p>}
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>
        );

      case 'number':
        return (
          <div key={field.name}>
            <Input
              label={field.label}
              type="number"
              name={field.name}
              value={value}
              onChange={(e) => onChange(field.name, parseFloat(e.target.value) || '')}
              placeholder={field.placeholder}
              required={field.required}
              disabled={disabled}
              min={field.min}
              max={field.max}
              error={error}
            />
            {field.helpText && <p className="text-xs text-gray-500 mt-1">{field.helpText}</p>}
          </div>
        );

      default:
        return (
          <div key={field.name}>
            <Input
              label={field.label}
              type={field.type}
              name={field.name}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              required={field.required}
              disabled={disabled}
              error={error}
            />
            {field.helpText && <p className="text-xs text-gray-500 mt-1">{field.helpText}</p>}
          </div>
        );
    }
  };

  return <div className="space-y-4">{fields.map(renderField)}</div>;
}
