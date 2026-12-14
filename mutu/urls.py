from django.urls import path
from . import views

app_name = 'mutu'
urlpatterns = [
  path('', views.index, name='index'),
  path('kunjunganPasien', views.kunjungan_pasien, name='kunjungan-pasien'),
  path('kronologi', views.kronologi, name='kronologi'),
  path('cariUser', views.cari_user, name='cari_user'),
  path('cariStaf', views.cari_staf, name='cari_staf'),
  path('grading', views.grading, name='grading'),
  path('investigasi', views.investigasi, name='investigasi'),
  path('investigasiDilihat', views.investigasiDilihat, name='investigasiDilihat'),
  path('cekNik', views.cek_nik, name='cek_nik'),
  path('cekKaryawan', views.cek_karyawan, name='cek_karyawan'),
  path('cariKaru', views.cariKaru, name='cariKaru'),
  path('kirimKronologi', views.kirimKronologi, name='kirimKronologi'),
  path('userMutu', views.userMutu, name='userMutu'),
  path('createUserMutu', views.createUserMutu, name='createUserMutu'),
  path('updateUserMutu', views.updateUserMutu, name='updateUserMutu'),
  path('deleteUserMutu', views.deleteUserMutu, name='deleteUserMutu'),
  path('loginMutu', views.loginMutu, name='loginMutu'),
  path('loginStaf', views.loginStaf, name='loginStaf'),
  path('loginLainya', views.loginLainya, name='loginLainya'),
  path('getPermissions', views.getPermissions, name='getPermissions'),
  path('updatePermissions', views.updatePermissions, name='updatePermissions'),
  path('getListKronologi', views.getListKronologi, name='getListKronologi'),
  path('verifikasiKronologi', views.verifikasiKronologi, name='verifikasiKronologi'),
  path('updateProfile', views.updateProfile, name='updateProfile'),
]
