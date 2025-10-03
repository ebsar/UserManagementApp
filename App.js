
import React, { useEffect, useState, createContext, useContext } from 'react';
import { SafeAreaView, View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const UsersContext = createContext();

function useUsers() {
  return useContext(UsersContext);
}

function UsersProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('https://jsonplaceholder.typicode.com/users');
      const json = await res.json();
      setUsers(json);
    } catch (e) {
      Alert.alert('Fetch error', String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const addUser = (user) => {
    const id = Date.now();
    setUsers((prev) => [{ id, ...user }, ...prev]);
  };

  const updateUser = (id, patch) => {
    setUsers((prev) => prev.map(u => (String(u.id) === String(id) ? { ...u, ...patch } : u)));
  };

  const deleteUser = (userToDelete) => {
    setUsers((prev) => prev.filter(u => u.email !== userToDelete.email));
  };

  return (
    <UsersContext.Provider value={{ users, loading, addUser, updateUser, deleteUser }}>
      {children}
    </UsersContext.Provider>
  );
}
function HomeScreen({ navigation }) {
  const { users, loading } = useUsers();
  const [query, setQuery] = useState('');

  const filtered = users.filter(u => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (u.name && u.name.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q));
  });

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.header}>
        <Text style={styles.title}>Users</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddUser')}>
          <Text style={{ color: 'white' }}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <TextInput placeholder="Search by name or email" value={query} onChangeText={setQuery} style={styles.search} />
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Details', { user: item })}>
              <View>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.sub}>{item.email} • {item.company?.name ?? ''}</Text>
              </View>
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#eee' }} />}
        />
      )}
    </SafeAreaView>
  );
}

function DetailsScreen({ route, navigation }) {
  const { user } = route.params;
  const { deleteUser, updateUser } = useUsers();

  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [website, setWebsite] = useState(user.website || '');
  const [address, setAddress] = useState(
    user.address ? `${user.address.street ?? ''} ${user.address.suite ?? ''}, ${user.address.city ?? ''} ${user.address.zipcode ?? ''}` : ''
  );

  const handleDelete = () => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete ${user.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteUser(user);
            navigation.navigate('Home');
          },
        },
      ]
    );
  };

  const handleUpdate = () => {
    if (!name.trim()) return Alert.alert('Validation', 'Name is required');
    if (!email.trim()) return Alert.alert('Validation', 'Email is required');

    updateUser(user.id, { name: name.trim(), email: email.trim(), phone, website, address });
    Alert.alert('Success', 'User updated');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.inputLabel}>Name *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />

        <Text style={styles.inputLabel}>Email *</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.inputLabel}>Phone</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} />

        <Text style={styles.inputLabel}>Website</Text>
        <TextInput style={styles.input} value={website} onChangeText={setWebsite} />

        <Text style={styles.inputLabel}>Address</Text>
        <TextInput style={styles.input} value={address} onChangeText={setAddress} />

        <TouchableOpacity style={styles.submitBtn} onPress={handleUpdate}>
          <Text style={{ color: 'white' }}>Update User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: '#dc3545', marginTop: 10 }]}
          onPress={handleDelete}
        >
          <Text style={{ color: 'white' }}>Delete User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: '#999', marginTop: 10 }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={{ color: 'white' }}>Back</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
function AddUserScreen({ navigation }) {
  const { addUser } = useUsers();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');

  const validateEmail = (em) => {
    const re = /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(".+"))@(([^<>()[\]\\.,;:\s@\"]+\.)+[^<>()[\]\\.,;:\s@\"]{2,})$/i;
    return re.test(String(em).toLowerCase());
  };

  const submit = () => {
    if (!name.trim()) return Alert.alert('Validation', 'Name is required');
    if (!email.trim() || !validateEmail(email)) return Alert.alert('Validation', 'Valid email is required');

    const newUser = { name: name.trim(), email: email.trim(), phone: phone.trim(), website: website.trim(), address: address.trim() };
    addUser(newUser);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.inputLabel}>Name *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Full name" />

        <Text style={styles.inputLabel}>Email *</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.inputLabel}>Phone</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Phone Number" />

        <Text style={styles.inputLabel}>Website</Text>
        <TextInput style={styles.input} value={website} onChangeText={setWebsite} placeholder="Your Website" />

        <Text style={styles.inputLabel}>Address</Text>
        <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Your Address" />

        <TouchableOpacity style={styles.submitBtn} onPress={submit}>
          <Text style={{ color: 'white' }}>Save</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.submitBtn, { backgroundColor: '#999', marginTop: 8 }]} onPress={() => navigation.goBack()}>
          <Text style={{ color: 'white' }}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <UsersProvider>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Details" component={DetailsScreen} options={{ title: 'User Details' }} />
          <Stack.Screen name="AddUser" component={AddUserScreen} options={{ title: 'Add New User' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </UsersProvider>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '700' },
  addBtn: { backgroundColor: '#007AFF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  searchWrap: { paddingHorizontal: 16, paddingBottom: 8 },
  search: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 8 },
  row: { padding: 16, backgroundColor: 'white' },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { color: '#666', marginTop: 4 },
  detailName: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  detailLabel: { marginTop: 12, fontWeight: '600' },
  detailValue: { marginTop: 4 },
  inputLabel: { marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 6, padding: 10, marginTop: 6 },
  submitBtn: { marginTop: 20, backgroundColor: '#28a745', padding: 12, borderRadius: 8, alignItems: 'center' },
});
