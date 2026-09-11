FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY FilmWhere.Server/FilmWhere.Server.csproj FilmWhere.Server/
COPY filmwhere.client/filmwhere.client.esproj filmwhere.client/
RUN dotnet restore FilmWhere.Server/FilmWhere.Server.csproj -p:BuildProjectReferences=false
COPY FilmWhere.Server/ FilmWhere.Server/
WORKDIR /src/FilmWhere.Server
RUN dotnet publish -c Release -o /app --no-restore -p:BuildProjectReferences=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "FilmWhere.Server.dll"]
