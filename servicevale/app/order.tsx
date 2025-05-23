import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { databases } from '../lib/appwrite';
import { ID } from 'appwrite';
import DateTimePicker from '@react-native-community/datetimepicker';
import { styles } from '../constants/OrderScreen.styles';

const DATABASE_ID = '681c428b00159abb5e8b';
const COLLECTION_ID = '681d92600018a87c1478';

type FormData = {
  serviceboyName: string;
  clientName: string;
  phoneNumber: string;
  address: string;
  billAmount: string;
  serviceType: string;
  status: string;
  serviceDate: string;
  serviceTime: string;
  timePeriod: 'AM' | 'PM';
};

const OrderScreen = () => {
  const { applicantName, serviceType } = useLocalSearchParams<{
    applicantName: string;
    serviceType: string
  }>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  
  // For date picker
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [timeInput, setTimeInput] = useState('12:00'); 

  const formatDateToDMY = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const [formData, setFormData] = useState<FormData>({
    serviceboyName: applicantName || '',
    clientName: '',
    phoneNumber: '',
    address: '',
    billAmount: '',
    serviceType: serviceType || '',
    status: 'pending',
    serviceDate: formatDateToDMY(new Date()), // Default to today's date in dd/mm/yyyy
    serviceTime: '12:00', // Default time
    timePeriod: 'AM' // Default period
  });

  const handleTimeChange = (text: string) => {
    // Remove any non-digit characters
    let digits = text.replace(/[^\d]/g, '');
    
    // Limit to 4 digits (HHMM)
    if (digits.length > 4) {
      digits = digits.substring(0, 4);
    }
    
    // Format with colon
    let formatted = '';
    if (digits.length > 2) {
      formatted = `${digits.substring(0, 2)}:${digits.substring(2)}`;
    } else if (digits.length > 0) {
      formatted = digits;
    }
    
    setTimeInput(formatted);
    // Store the raw value without colon for processing
    setFormData(prev => ({ ...prev, serviceTime: digits }));
  };

  const handleChange = (name: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTimePeriodChange = (period: 'AM' | 'PM') => {
    setFormData(prev => ({ ...prev, timePeriod: period }));
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      handleChange('serviceDate', formatDateToDMY(date));
    }
  };

  const validateTime = (time: string) => {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;
    return timeRegex.test(time);
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.clientName.trim()) {
      newErrors.clientName = 'Client name is required';
    }
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Invalid phone number (10 digits required)';
    }
    if (!formData.serviceDate) {
      newErrors.serviceDate = 'Service date is required';
    }
    if (!formData.serviceTime || !validateTime(formData.serviceTime)) {
      newErrors.serviceTime = 'Please enter a valid time (HH:MM)';
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill all required fields correctly');
      return;
    }
    
    // Convert display format to 24-hour format for sorting
    const [hours, minutes] = formData.serviceTime.split(':');
    let militaryHours = parseInt(hours, 10);
    
    if (formData.timePeriod === 'PM' && militaryHours < 12) {
      militaryHours += 12;
    } else if (formData.timePeriod === 'AM' && militaryHours === 12) {
      militaryHours = 0;
    }
    
    const sortableTime = `${String(militaryHours).padStart(2, '0')}:${minutes}`;
    const [day, month, year] = formData.serviceDate.split('/');
    const sortableDate = `${year}-${month}-${day}`;

    setIsSubmitting(true);
    try {
      const response = await databases.createDocument(
        DATABASE_ID,
        COLLECTION_ID,
        ID.unique(),
        {
          serviceboyName: formData.serviceboyName,
          clientName: formData.clientName,
          phoneNumber: formData.phoneNumber,
          address: formData.address,
          billAmount: formData.billAmount,
          serviceType: formData.serviceType,
          status: 'pending',
          serviceDate: sortableDate,
          serviceTime: sortableTime
        }
      );
      
      Alert.alert('Success', 'Order created successfully!');
      router.push({
        pathname: '/pending',
        params: {
          newService: JSON.stringify({
            serviceType: formData.serviceType,
            clientName: formData.clientName,
            address: formData.address,
            phoneNumber: formData.phoneNumber,
            billAmount: formData.billAmount,
            status: 'pending',
            serviceboyName: formData.serviceboyName,
            serviceDate: formData.serviceDate,
            serviceTime: `${formData.serviceTime} ${formData.timePeriod}`,
            createdAt: response.$createdAt
          })
        }
      });
    } catch (error) {
      console.error('Error creating order:', error);
      Alert.alert('Error', 'Failed to create order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>New Service Order</Text>
        <Text style={styles.headerSubtitle}>Fill in the details below</Text>
      </View>
      <View style={styles.formContainer}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Information</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Service Boy</Text>
            <View style={styles.readOnlyContainer}>
              <Text style={styles.readOnlyText}>{formData.serviceboyName}</Text>
            </View>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Service Type</Text>
            <View style={styles.readOnlyContainer}>
              <Text style={styles.readOnlyText}>{serviceType}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Schedule</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Service Date <Text style={styles.required}>*</Text></Text>
            <TouchableOpacity 
              style={styles.input}
              onPress={() => setShowDatePicker(true)}
            >
              <Text>{formData.serviceDate}</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                onChange={handleDateChange}
                minimumDate={new Date()} // Can't select past dates
              />
            )}
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Service Time <Text style={styles.required}>*</Text></Text>
            <View style={styles.timeInputContainer}>
              <TextInput
                style={[styles.input, styles.timeInput]}
                value={timeInput}
                onChangeText={handleTimeChange}
                placeholder="HH:MM"
                keyboardType="numeric"
                maxLength={5}
              />
              <View style={styles.timePeriodContainer}>
                <TouchableOpacity
                  style={[
                    styles.timePeriodButton,
                    formData.timePeriod === 'AM' && styles.timePeriodButtonActive
                  ]}
                  onPress={() => handleTimePeriodChange('AM')}
                >
                  <Text style={[
                    styles.timePeriodText,
                    formData.timePeriod === 'AM' && styles.timePeriodTextActive
                  ]}>
                    AM
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.timePeriodButton,
                    formData.timePeriod === 'PM' && styles.timePeriodButtonActive
                  ]}
                  onPress={() => handleTimePeriodChange('PM')}
                >
                  <Text style={[
                    styles.timePeriodText,
                    formData.timePeriod === 'PM' && styles.timePeriodTextActive
                  ]}>
                    PM
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Rest of your form remains the same */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Client Details</Text>
          <View style={styles.field}>
            <Text style={styles.label}>
              Full Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={formData.clientName}
              onChangeText={(text) => handleChange('clientName', text)}
              placeholder="Client name"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Phone Number <Text style={styles.required}>*</Text></Text>
            <View style={styles.inputContainer}>
              <MaterialIcons name="phone" size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.inputWithIcon}
                placeholder="10-digit mobile number"
                value={formData.phoneNumber}
                onChangeText={(text) => handleChange('phoneNumber', text)}
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Service Address</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.address}
              onChangeText={(text) => handleChange('address', text)}
              placeholder="Full address with landmarks"
              multiline
              numberOfLines={4}
            />
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Billing Information</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Amount</Text>
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="currency-inr" size={16} color="#6B7280" />
              <TextInput
                style={styles.inputWithIcon}
                value={formData.billAmount?.toString() ?? ''}
                onChangeText={(text) => handleChange('billAmount', text)}
                placeholder="0.00"
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        <Text style={styles.submitButtonText}>
          {isSubmitting ? 'Creating...' : 'Create Service Order'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default OrderScreen;